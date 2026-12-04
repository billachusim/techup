-- Tech Faculty Work (work.techfaculty.ng): full Slack import (Bill, 4 Dec 2026).
-- Every Slack channel (except #random) becomes a channel here with the same name, topic, privacy and
-- members, and its whole visible history (threads and reactions included) is copied in.
-- Slack has ~700 people and many have no website account yet, so each Slack person gets a row in
-- app_slack_people. Their messages show their Slack name and photo, and the moment they sign in with
-- the same email they own those messages and join their channels.
-- The website job /api/public/jobs/slack-mirror does the Slack reading (no AI). Additive only.

-- ---------- Slack people ----------
CREATE TABLE IF NOT EXISTS public.app_slack_people (
  slack_user_id text PRIMARY KEY,
  name text NOT NULL DEFAULT 'Slack member' CHECK (char_length(name) <= 120),
  real_name text CHECK (char_length(real_name) <= 120),
  title text CHECK (char_length(title) <= 160),
  avatar_url text CHECK (char_length(avatar_url) <= 600),
  email text CHECK (char_length(email) <= 254),
  is_bot boolean NOT NULL DEFAULT false,
  deleted boolean NOT NULL DEFAULT false,
  is_admin boolean NOT NULL DEFAULT false,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_slack_people_email_idx ON public.app_slack_people (lower(email));
CREATE INDEX IF NOT EXISTS app_slack_people_user_idx ON public.app_slack_people (user_id);
ALTER TABLE public.app_slack_people ENABLE ROW LEVEL SECURITY;
-- Signed-in people can see names and photos (to show who wrote what), never emails.
REVOKE ALL ON public.app_slack_people FROM anon, authenticated;
GRANT SELECT (slack_user_id, name, real_name, title, avatar_url, is_bot, deleted, user_id) ON public.app_slack_people TO authenticated;
GRANT ALL ON public.app_slack_people TO service_role;
DROP POLICY IF EXISTS "slack people read" ON public.app_slack_people;
CREATE POLICY "slack people read" ON public.app_slack_people FOR SELECT TO authenticated USING (true);

-- ---------- Channels and messages carry their Slack origin ----------
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS slack_channel_id text;
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS is_private boolean NOT NULL DEFAULT false;
CREATE UNIQUE INDEX IF NOT EXISTS app_conversations_slack_idx ON public.app_conversations (slack_channel_id) WHERE slack_channel_id IS NOT NULL;

ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS slack_user_id text;
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS slack_reactions jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE INDEX IF NOT EXISTS app_messages_slack_user_idx ON public.app_messages (slack_user_id) WHERE slack_user_id IS NOT NULL;

-- Slack membership, kept for people who have no account yet.
CREATE TABLE IF NOT EXISTS public.app_slack_channel_members (
  slack_channel_id text NOT NULL,
  slack_user_id text NOT NULL,
  PRIMARY KEY (slack_channel_id, slack_user_id)
);
CREATE INDEX IF NOT EXISTS app_slack_channel_members_user_idx ON public.app_slack_channel_members (slack_user_id);
ALTER TABLE public.app_slack_channel_members ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.app_slack_channel_members TO service_role;
DROP POLICY IF EXISTS "slack channel members staff read" ON public.app_slack_channel_members;
CREATE POLICY "slack channel members staff read" ON public.app_slack_channel_members FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));

-- Import progress per channel: older pages are read with a saved cursor until the start is reached.
ALTER TABLE public.app_slack_mirror ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.app_slack_mirror ADD COLUMN IF NOT EXISTS backfill_cursor text;
ALTER TABLE public.app_slack_mirror ADD COLUMN IF NOT EXISTS backfill_done boolean NOT NULL DEFAULT false;
ALTER TABLE public.app_slack_mirror ADD COLUMN IF NOT EXISTS threads_pending text[] NOT NULL DEFAULT '{}';

-- ---------- Imported thread replies never notify ----------
-- Same as 20261204160000 except: notifications only for messages typed now (app/system), not imports.
CREATE OR REPLACE FUNCTION public.app_after_workspace_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE who text; c public.app_conversations%ROWTYPE;
BEGIN
  BEGIN
    IF NEW.thread_root IS NOT NULL THEN
      UPDATE public.app_messages SET reply_count = reply_count + 1, last_reply_at = greatest(coalesce(last_reply_at, NEW.created_at), NEW.created_at)
       WHERE id = NEW.thread_root;
      IF NEW.source IN ('app','system') THEN
        INSERT INTO public.app_notifications (user_id, kind, title, body, link)
        SELECT DISTINCT u, 'thread', 'New reply in a thread', left(NEW.body, 200), '/chat/' || NEW.conversation_id || '?thread=' || NEW.thread_root
          FROM (SELECT sender_id AS u FROM public.app_messages WHERE id = NEW.thread_root
                UNION SELECT sender_id FROM public.app_messages WHERE thread_root = NEW.thread_root) t
         WHERE u IS NOT NULL AND u IS DISTINCT FROM NEW.sender_id
           AND NOT EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.conversation_id = NEW.conversation_id AND m.user_id = u AND m.muted)
           AND NOT (u = ANY (NEW.mentions));
      END IF;
    END IF;
    IF NEW.source = 'app' AND (cardinality(NEW.mentions) > 0 OR NEW.mention_all) THEN
      SELECT * INTO c FROM public.app_conversations WHERE id = NEW.conversation_id;
      SELECT coalesce(nullif(p.name, ''), 'Someone') INTO who FROM public.profiles p WHERE p.id = NEW.sender_id;
      INSERT INTO public.app_notifications (user_id, kind, title, body, link)
      SELECT m.user_id, 'mention',
             coalesce(who, 'Someone') || ' mentioned you' || CASE WHEN c.kind = 'channel' THEN ' in ' || coalesce(c.title, 'a channel') ELSE '' END,
             left(NEW.body, 200),
             '/chat/' || NEW.conversation_id || CASE WHEN NEW.thread_root IS NOT NULL THEN '?thread=' || NEW.thread_root ELSE '' END
        FROM public.app_conversation_members m
       WHERE m.conversation_id = NEW.conversation_id AND m.user_id IS DISTINCT FROM NEW.sender_id
         AND (m.user_id = ANY (NEW.mentions) OR (NEW.mention_all AND NOT m.muted))
       LIMIT 5000;
    END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_after_workspace_message: %', SQLERRM;
  END;
  RETURN NEW;
END $$;

-- ---------- Link Slack people to accounts ----------
-- By email (auth.users) or a stored slack_user_id (profiles, talent_profiles). Linked people own their
-- imported messages and join every channel they are in on Slack. Safe to run again any time.
CREATE OR REPLACE FUNCTION public.app_slack_link_people(p_only text DEFAULT NULL)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer := 0;
BEGIN
  UPDATE public.app_slack_people sp SET user_id = x.uid, updated_at = now()
    FROM (
      SELECT DISTINCT ON (sp2.slack_user_id) sp2.slack_user_id, coalesce(t.user_id, p.id, u.id) AS uid
        FROM public.app_slack_people sp2
        LEFT JOIN public.talent_profiles t ON t.slack_user_id = sp2.slack_user_id AND t.user_id IS NOT NULL
        LEFT JOIN public.profiles p ON p.slack_user_id = sp2.slack_user_id
        LEFT JOIN auth.users u ON sp2.email IS NOT NULL AND lower(u.email) = lower(sp2.email)
       WHERE sp2.user_id IS NULL AND NOT sp2.is_bot
         AND (p_only IS NULL OR sp2.slack_user_id = p_only)
       ORDER BY sp2.slack_user_id
    ) x
   WHERE sp.slack_user_id = x.slack_user_id AND x.uid IS NOT NULL;
  GET DIAGNOSTICS n = ROW_COUNT;

  -- Their messages become theirs.
  UPDATE public.app_messages m SET sender_id = sp.user_id, author_label = NULL
    FROM public.app_slack_people sp
   WHERE m.slack_user_id = sp.slack_user_id AND sp.user_id IS NOT NULL AND m.sender_id IS NULL
     AND m.source = 'slack' AND (p_only IS NULL OR sp.slack_user_id = p_only);

  -- Their Slack channels become their channels (read up to now, so old history isn't "unread").
  INSERT INTO public.app_conversation_members (conversation_id, user_id, last_read_at)
  SELECT c.id, sp.user_id, now()
    FROM public.app_slack_channel_members scm
    JOIN public.app_slack_people sp ON sp.slack_user_id = scm.slack_user_id AND sp.user_id IS NOT NULL
    JOIN public.app_conversations c ON c.slack_channel_id = scm.slack_channel_id
   WHERE p_only IS NULL OR sp.slack_user_id = p_only
  ON CONFLICT DO NOTHING;
  RETURN n;
END $$;

-- New accounts: link their Slack history as soon as their profile exists (never blocks sign-up).
CREATE OR REPLACE FUNCTION public.app_slack_link_new_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s text;
BEGIN
  BEGIN
    SELECT sp.slack_user_id INTO s FROM public.app_slack_people sp
      JOIN auth.users u ON lower(u.email) = lower(sp.email)
     WHERE u.id = NEW.id AND sp.user_id IS NULL LIMIT 1;
    IF s IS NOT NULL THEN PERFORM public.app_slack_link_people(s); END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_slack_link_new_profile: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_slack_link_new_profile ON public.profiles;
CREATE TRIGGER app_slack_link_new_profile AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.app_slack_link_new_profile();

-- ---------- Import RPCs (website service role only) ----------
-- People: [{id, name, real_name, title, avatar, email, is_bot, deleted, is_admin}]
CREATE OR REPLACE FUNCTION public.app_slack_import_people(p_rows jsonb)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 1000 THEN RAISE EXCEPTION 'Send an array of at most 1000 people'; END IF;
  INSERT INTO public.app_slack_people (slack_user_id, name, real_name, title, avatar_url, email, is_bot, deleted, is_admin, updated_at)
  SELECT r->>'id', left(coalesce(nullif(r->>'name', ''), 'Slack member'), 120), left(r->>'real_name', 120), left(r->>'title', 160),
         left(r->>'avatar', 600), lower(left(nullif(r->>'email', ''), 254)),
         coalesce((r->>'is_bot')::boolean, false), coalesce((r->>'deleted')::boolean, false), coalesce((r->>'is_admin')::boolean, false), now()
    FROM jsonb_array_elements(p_rows) r
   WHERE coalesce(r->>'id', '') <> ''
  ON CONFLICT (slack_user_id) DO UPDATE SET name = EXCLUDED.name, real_name = EXCLUDED.real_name, title = EXCLUDED.title,
    avatar_url = EXCLUDED.avatar_url, email = coalesce(EXCLUDED.email, app_slack_people.email), is_bot = EXCLUDED.is_bot,
    deleted = EXCLUDED.deleted, is_admin = EXCLUDED.is_admin, updated_at = now();
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- One channel: {id, name, topic, purpose, is_private, is_archived, members: [slack ids]}. Returns the chat id.
-- App channels with the same name (#general, #talents-general, #students-general) are reused.
CREATE OR REPLACE FUNCTION public.app_slack_import_channel(p jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; sid text := p->>'id'; nm text; v_slug text; aud text := 'custom';
BEGIN
  IF coalesce(sid, '') = '' THEN RAISE EXCEPTION 'Channel id missing'; END IF;
  nm := left(coalesce(nullif(p->>'name', ''), 'channel'), 80);
  v_slug := left(regexp_replace(lower(nm), '[^a-z0-9-]+', '-', 'g'), 40);
  IF char_length(v_slug) < 2 THEN v_slug := NULL; END IF;
  SELECT id INTO cid FROM public.app_conversations WHERE slack_channel_id = sid;
  -- The app already has some of these channels (#general, #talents-general, #students-general): adopt
  -- an unlinked app channel with the same name instead of making a second one.
  IF cid IS NULL AND v_slug IS NOT NULL THEN
    SELECT id INTO cid FROM public.app_conversations WHERE kind = 'channel' AND slack_channel_id IS NULL AND slug = v_slug LIMIT 1;
  END IF;
  -- A name already used by another Slack-linked chat gets a short suffix (never expected, but safe).
  IF cid IS NULL AND v_slug IS NOT NULL AND EXISTS (SELECT 1 FROM public.app_conversations WHERE slug = v_slug) THEN
    v_slug := left(v_slug, 34) || '-' || lower(right(sid, 5));
  END IF;
  IF sid = 'C0CNHHA546L' THEN aud := 'talents'; ELSIF sid = 'C0C5G8M39T7' THEN aud := 'students'; END IF;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, title, description, audience, slack_channel_id, is_private, auto_join, topic, slug, archived_at)
    VALUES ('channel', nm, left(nullif(p->>'purpose', ''), 600), aud, sid, coalesce((p->>'is_private')::boolean, false), false,
            left(nullif(p->>'topic', ''), 250), v_slug, CASE WHEN coalesce((p->>'is_archived')::boolean, false) THEN now() END)
    RETURNING id INTO cid;
  ELSE
    -- Adopted app channels keep their app titles; their slug carries the Slack name (Work shows #slug).
    UPDATE public.app_conversations SET slack_channel_id = sid,
      title = CASE WHEN created_by IS NULL AND slack_channel_id = sid THEN nm ELSE title END,
      description = coalesce(left(nullif(p->>'purpose', ''), 600), description),
      topic = coalesce(left(nullif(p->>'topic', ''), 250), topic),
      is_private = coalesce((p->>'is_private')::boolean, is_private),
      slug = CASE WHEN v_slug IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.app_conversations o WHERE o.slug = v_slug AND o.id <> cid)
                  THEN v_slug ELSE app_conversations.slug END,
      archived_at = CASE WHEN coalesce((p->>'is_archived')::boolean, false) THEN coalesce(archived_at, now()) ELSE NULL END
     WHERE id = cid;
  END IF;
  IF jsonb_typeof(p->'members') = 'array' THEN
    DELETE FROM public.app_slack_channel_members WHERE slack_channel_id = sid
       AND NOT (slack_user_id IN (SELECT jsonb_array_elements_text(p->'members')));
    INSERT INTO public.app_slack_channel_members (slack_channel_id, slack_user_id)
    SELECT sid, m FROM jsonb_array_elements_text(p->'members') m ON CONFLICT DO NOTHING;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, last_read_at)
    SELECT cid, sp.user_id, now()
      FROM public.app_slack_people sp
     WHERE sp.user_id IS NOT NULL AND sp.slack_user_id IN (SELECT jsonb_array_elements_text(p->'members'))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN cid;
END $$;

-- Messages for one chat: [{ts, user, body, thread_ts, attachments, reactions}], roots before replies.
-- Same ts twice updates reactions and text instead of duplicating. Returns counts.
CREATE OR REPLACE FUNCTION public.app_slack_import_messages(p_conv uuid, p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; sp public.app_slack_people%ROWTYPE; root uuid; mid uuid; ch text; added int := 0; updated int := 0; skipped int := 0;
BEGIN
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 500 THEN RAISE EXCEPTION 'Send an array of at most 500 rows'; END IF;
  SELECT coalesce(slack_channel_id, '') INTO ch FROM public.app_conversations WHERE id = p_conv;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown chat'; END IF;
  -- source_ref is '<slack channel>:<ts>', the same form the first mirror used for the lounges.
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    BEGIN
      IF coalesce(r->>'ts', '') = '' OR (coalesce(trim(r->>'body'), '') = '' AND coalesce(jsonb_array_length(r->'attachments'), 0) = 0) THEN
        skipped := skipped + 1; CONTINUE;
      END IF;
      sp := NULL; root := NULL;
      IF coalesce(r->>'user', '') <> '' THEN SELECT * INTO sp FROM public.app_slack_people WHERE slack_user_id = r->>'user'; END IF;
      IF coalesce(r->>'thread_ts', '') <> '' AND r->>'thread_ts' <> r->>'ts' THEN
        SELECT id INTO root FROM public.app_messages
         WHERE conversation_id = p_conv AND source = 'slack' AND source_ref = ch || ':' || (r->>'thread_ts') AND thread_root IS NULL;
        IF root IS NULL THEN skipped := skipped + 1; CONTINUE; END IF;
      END IF;
      UPDATE public.app_messages SET slack_reactions = coalesce(r->'reactions', '[]'::jsonb),
             body = coalesce(nullif(left(r->>'body', 4000), ''), body),
             attachments = coalesce(r->'attachments', attachments)
       WHERE conversation_id = p_conv AND source = 'slack' AND source_ref = ch || ':' || (r->>'ts')
      RETURNING id INTO mid;
      IF mid IS NOT NULL THEN updated := updated + 1; CONTINUE; END IF;
      INSERT INTO public.app_messages (conversation_id, sender_id, body, source, source_ref, author_label, created_at,
                                       thread_root, also_in_channel, slack_user_id, slack_reactions, attachments)
      VALUES (p_conv, sp.user_id,
              left(coalesce(nullif(trim(r->>'body'), ''), '(file)'), 4000), 'slack', ch || ':' || (r->>'ts'),
              CASE WHEN sp.user_id IS NULL THEN left(coalesce(sp.name, nullif(r->>'label', ''), 'Slack member'), 80) END,
              to_timestamp((r->>'ts')::numeric), root, coalesce((r->>'broadcast')::boolean, false),
              nullif(r->>'user', ''), coalesce(r->'reactions', '[]'::jsonb), coalesce(r->'attachments', '[]'::jsonb));
      added := added + 1;
    EXCEPTION WHEN others THEN
      skipped := skipped + 1;
    END;
  END LOOP;
  RETURN jsonb_build_object('added', added, 'updated', updated, 'skipped', skipped);
END $$;

REVOKE ALL ON FUNCTION public.app_slack_link_people(text), public.app_slack_link_new_profile(),
  public.app_slack_import_people(jsonb), public.app_slack_import_channel(jsonb), public.app_slack_import_messages(uuid, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_link_people(text), public.app_slack_import_people(jsonb),
  public.app_slack_import_channel(jsonb), public.app_slack_import_messages(uuid, jsonb) TO service_role;
