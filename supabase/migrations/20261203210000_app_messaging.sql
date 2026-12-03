-- Tech Faculty mobile app: messaging, notifications, moderation, account deletion (Bill, 3 Dec 2026).
-- Additive only. Nothing the website uses is changed. Every new table has RLS and explicit GRANTs.
--
-- Chat kinds:
--   support  one per user, "Message Tech Faculty"; the user plus all staff (staff read every support chat)
--   channel  staff-created groups with an audience (students, talents, businesses, staff, everyone, custom)
--   direct   private chat. Anyone <-> a staff member (admin/moderator) always; member <-> member only
--            when app_settings.member_chats_enabled is true (off at launch: "not available yet").
--   project  a business's project chat with its project manager and the Tech Faculty team.
-- Store rules for user-generated content (Apple 1.2, Google Play UGC): community rules accepted
-- before posting, report, block, hide, mute, and a word filter on every message.

-- ---------- Tables ----------
CREATE TABLE IF NOT EXISTS public.app_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('support','channel','direct','project')),
  title text CHECK (char_length(title) <= 120),
  description text CHECK (char_length(description) <= 600),
  audience text NOT NULL DEFAULT 'custom' CHECK (audience IN ('students','talents','businesses','staff','everyone','custom')),
  owner_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  staff_only_posting boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  last_message_at timestamptz,
  last_message_preview text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS app_conversations_one_support ON public.app_conversations (owner_user_id) WHERE kind = 'support';
CREATE INDEX IF NOT EXISTS app_conversations_last_idx ON public.app_conversations (last_message_at DESC NULLS LAST);

CREATE TABLE IF NOT EXISTS public.app_conversation_members (
  conversation_id uuid NOT NULL REFERENCES public.app_conversations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('member','moderator')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  last_read_at timestamptz NOT NULL DEFAULT now(),
  muted boolean NOT NULL DEFAULT false,
  PRIMARY KEY (conversation_id, user_id)
);
CREATE INDEX IF NOT EXISTS app_members_user_idx ON public.app_conversation_members (user_id);

CREATE TABLE IF NOT EXISTS public.app_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.app_conversations(id) ON DELETE CASCADE,
  sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  reply_to uuid REFERENCES public.app_messages(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz,
  deleted_at timestamptz,
  hidden_at timestamptz,
  hidden_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  hidden_reason text
);
CREATE INDEX IF NOT EXISTS app_messages_conv_idx ON public.app_messages (conversation_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.app_message_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id uuid NOT NULL REFERENCES public.app_messages(id) ON DELETE CASCADE,
  reporter_id uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  reason text NOT NULL CHECK (char_length(reason) BETWEEN 1 AND 500),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','actioned','dismissed')),
  handled_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  handled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (message_id, reporter_id)
);

-- A muted (banned) user can read but not post. until NULL = until lifted.
CREATE TABLE IF NOT EXISTS public.app_user_bans (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  reason text,
  banned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.app_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'general',
  title text NOT NULL CHECK (char_length(title) <= 160),
  body text CHECK (char_length(body) <= 1000),
  link text CHECK (char_length(link) <= 300),
  read_at timestamptz,
  pushed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_notifications_user_idx ON public.app_notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.app_device_tokens (
  token text PRIMARY KEY CHECK (char_length(token) <= 4096),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  platform text NOT NULL CHECK (platform IN ('android','ios','web')),
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_device_tokens_user_idx ON public.app_device_tokens (user_id);

-- App-wide switches (staff change them; everyone signed in can read them).
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);
INSERT INTO public.app_settings (key, value) VALUES ('member_chats_enabled', 'false'::jsonb) ON CONFLICT (key) DO NOTHING;

-- People I have blocked: I stop seeing their messages and they can't start a chat with me.
CREATE TABLE IF NOT EXISTS public.app_user_blocks (
  blocker_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  blocked_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CHECK (blocker_id <> blocked_id)
);

-- Community rules accepted (needed before posting).
CREATE TABLE IF NOT EXISTS public.app_rules_accepted (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  version integer NOT NULL DEFAULT 1,
  accepted_at timestamptz NOT NULL DEFAULT now()
);

-- Word filter: matching words are masked with *** before a message is saved.
CREATE TABLE IF NOT EXISTS public.app_blocked_words (
  word text PRIMARY KEY CHECK (char_length(word) BETWEEN 2 AND 40),
  created_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.app_blocked_words (word) VALUES
  ('fuck'),('fucking'),('shit'),('bitch'),('bastard'),('asshole'),('cunt'),('dick'),('pussy'),('nigga'),('nigger'),
  ('mumu'),('ode'),('ashawo'),('olodo'),('werey'),('mugu'),('idiot'),('stupid'),('fool'),('porn'),('nude'),('nudes')
ON CONFLICT DO NOTHING;

-- ---------- Helpers (SECURITY DEFINER so policies never recurse) ----------
CREATE OR REPLACE FUNCTION public.app_is_member(p_conv uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_conversation_members WHERE conversation_id = p_conv AND user_id = auth.uid())
$$;

CREATE OR REPLACE FUNCTION public.app_is_banned(p_user uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_user_bans WHERE user_id = p_user AND (until IS NULL OR until > now()))
$$;

CREATE OR REPLACE FUNCTION public.app_is_moderator(p_conv uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_staff(auth.uid()) OR EXISTS (
    SELECT 1 FROM public.app_conversation_members
    WHERE conversation_id = p_conv AND user_id = auth.uid() AND role = 'moderator')
$$;

CREATE OR REPLACE FUNCTION public.app_can_post(p_conv uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT public.app_is_banned(auth.uid())
    AND (public.is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.app_rules_accepted WHERE user_id = auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.app_conversations c
      WHERE c.id = p_conv AND c.archived_at IS NULL
        AND (public.is_staff(auth.uid())
             OR (public.app_is_member(c.id) AND (NOT c.staff_only_posting OR public.app_is_moderator(c.id)))))
$$;

-- Which audiences does a user belong to?
CREATE OR REPLACE FUNCTION public.app_user_audiences(p_user uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT array_remove(ARRAY[
    'everyone',
    CASE WHEN EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user AND faculty_id IS NOT NULL) THEN 'students' END,
    CASE WHEN EXISTS (SELECT 1 FROM public.talent_profiles WHERE user_id = p_user) THEN 'talents' END,
    CASE WHEN EXISTS (SELECT 1 FROM public.businesses WHERE user_id = p_user) THEN 'businesses' END,
    CASE WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user AND role IN ('admin','recruiter')) THEN 'staff' END
  ], NULL)
$$;

REVOKE ALL ON FUNCTION public.app_is_member(uuid), public.app_is_banned(uuid), public.app_is_moderator(uuid),
  public.app_can_post(uuid), public.app_user_audiences(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_is_member(uuid), public.app_is_banned(uuid), public.app_is_moderator(uuid),
  public.app_can_post(uuid) TO authenticated;

-- ---------- RLS ----------
ALTER TABLE public.app_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_message_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_user_bans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_device_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_user_blocks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_rules_accepted ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_blocked_words ENABLE ROW LEVEL SECURITY;

CREATE POLICY "app settings read" ON public.app_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "app settings staff" ON public.app_settings FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
CREATE POLICY "app blocks own" ON public.app_user_blocks FOR ALL TO authenticated
  USING (blocker_id = auth.uid()) WITH CHECK (blocker_id = auth.uid());
CREATE POLICY "app rules own" ON public.app_rules_accepted FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "app words staff" ON public.app_blocked_words FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "app conv read" ON public.app_conversations FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) OR public.app_is_member(id));
CREATE POLICY "app conv staff update" ON public.app_conversations FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "app members read" ON public.app_conversation_members FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()) OR public.app_is_member(conversation_id));
CREATE POLICY "app members own settings" ON public.app_conversation_members FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "app members staff write" ON public.app_conversation_members FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "app messages read" ON public.app_messages FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid())
         OR (public.app_is_member(conversation_id) AND (hidden_at IS NULL OR sender_id = auth.uid())));
CREATE POLICY "app messages send" ON public.app_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND public.app_can_post(conversation_id));

CREATE POLICY "app reports own" ON public.app_message_reports FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid() AND EXISTS (SELECT 1 FROM public.app_messages m WHERE m.id = message_id
    AND (public.app_is_member(m.conversation_id) OR public.is_staff(auth.uid()))));
CREATE POLICY "app reports read" ON public.app_message_reports FOR SELECT TO authenticated
  USING (reporter_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "app reports staff" ON public.app_message_reports FOR UPDATE TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "app bans read" ON public.app_user_bans FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "app bans staff" ON public.app_user_bans FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE POLICY "app notifications own" ON public.app_notifications FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "app notifications mark read" ON public.app_notifications FOR UPDATE TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "app tokens own" ON public.app_device_tokens FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ---------- Grants (column-limited where clients write) ----------
GRANT SELECT ON public.app_conversations, public.app_conversation_members, public.app_messages,
  public.app_message_reports, public.app_user_bans, public.app_notifications TO authenticated;
GRANT UPDATE (title, description, staff_only_posting, archived_at) ON public.app_conversations TO authenticated;
GRANT UPDATE (last_read_at, muted) ON public.app_conversation_members TO authenticated;
GRANT INSERT, DELETE ON public.app_conversation_members TO authenticated; -- RLS: staff only
GRANT INSERT (conversation_id, body, reply_to) ON public.app_messages TO authenticated;
GRANT INSERT (message_id, reason) ON public.app_message_reports TO authenticated;
GRANT UPDATE (status, handled_by, handled_at) ON public.app_message_reports TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.app_user_bans TO authenticated;     -- RLS: staff only
GRANT UPDATE (read_at) ON public.app_notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_device_tokens TO authenticated;
GRANT SELECT ON public.app_settings, public.app_rules_accepted TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.app_settings TO authenticated;        -- RLS: staff only
GRANT SELECT, DELETE ON public.app_user_blocks TO authenticated;
GRANT INSERT (blocked_id) ON public.app_user_blocks TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.app_blocked_words TO authenticated;   -- RLS: staff only
GRANT ALL ON public.app_settings, public.app_user_blocks, public.app_rules_accepted, public.app_blocked_words TO service_role;
GRANT ALL ON public.app_conversations, public.app_conversation_members, public.app_messages,
  public.app_message_reports, public.app_user_bans, public.app_notifications, public.app_device_tokens TO service_role;

-- ---------- Triggers ----------
-- Word filter: mask blocked words (whole words, any case) before the message is stored.
CREATE OR REPLACE FUNCTION public.app_filter_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE w text;
BEGIN
  FOR w IN SELECT word FROM public.app_blocked_words LOOP
    NEW.body := regexp_replace(NEW.body, '\m' || w || '\M', repeat('*', char_length(w)), 'gi');
  END LOOP;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_filter_message ON public.app_messages;
CREATE TRIGGER app_filter_message BEFORE INSERT OR UPDATE OF body ON public.app_messages
  FOR EACH ROW EXECUTE FUNCTION public.app_filter_message();

-- New message: bump the chat, notify the other people in support/direct chats (channels stay quiet).
CREATE OR REPLACE FUNCTION public.app_after_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.app_conversations%ROWTYPE;
  sender_name text;
BEGIN
  SELECT * INTO c FROM public.app_conversations WHERE id = NEW.conversation_id;
  UPDATE public.app_conversations
     SET last_message_at = NEW.created_at, last_message_preview = left(NEW.body, 140)
   WHERE id = NEW.conversation_id;
  UPDATE public.app_conversation_members SET last_read_at = NEW.created_at
   WHERE conversation_id = NEW.conversation_id AND user_id = NEW.sender_id;

  SELECT coalesce(nullif(p.name, ''), 'Tech Faculty') INTO sender_name FROM public.profiles p WHERE p.id = NEW.sender_id;
  IF public.is_staff(NEW.sender_id) THEN sender_name := 'Tech Faculty'; END IF;

  IF c.kind IN ('direct','support') THEN
    INSERT INTO public.app_notifications (user_id, kind, title, body, link)
    SELECT m.user_id, 'message', coalesce(sender_name, 'New message'), left(NEW.body, 200), '/chat/' || NEW.conversation_id
      FROM public.app_conversation_members m
     WHERE m.conversation_id = NEW.conversation_id AND m.user_id <> NEW.sender_id AND NOT m.muted;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_after_message ON public.app_messages;
CREATE TRIGGER app_after_message AFTER INSERT ON public.app_messages
  FOR EACH ROW EXECUTE FUNCTION public.app_after_message();

-- ---------- RPCs ----------
-- My chats with last message and unread count, titled for the viewer.
CREATE OR REPLACE FUNCTION public.app_my_conversations()
RETURNS TABLE (id uuid, kind text, title text, description text, audience text, staff_only_posting boolean,
               last_message_at timestamptz, last_message_preview text, unread integer, muted boolean, can_post boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind,
    CASE
      WHEN c.kind = 'support' AND c.owner_user_id = auth.uid() THEN 'Tech Faculty support'
      WHEN c.kind = 'support' THEN 'Support: ' || coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'member')
      WHEN c.kind = 'direct' THEN coalesce(c.title, (
        SELECT coalesce(nullif(p.name, ''), 'Member')
          FROM public.app_conversation_members o LEFT JOIN public.profiles p ON p.id = o.user_id
         WHERE o.conversation_id = c.id AND o.user_id <> auth.uid() LIMIT 1))
      ELSE c.title END,
    c.description, c.audience, c.staff_only_posting, c.last_message_at, c.last_message_preview,
    (SELECT count(*)::int FROM public.app_messages m
      WHERE m.conversation_id = c.id AND m.deleted_at IS NULL AND m.hidden_at IS NULL
        AND m.sender_id IS DISTINCT FROM auth.uid()
        AND m.created_at > coalesce(me.last_read_at, '-infinity')),
    coalesce(me.muted, false),
    public.app_can_post(c.id)
  FROM public.app_conversations c
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (public.is_staff(auth.uid()) AND c.kind = 'support'))
  ORDER BY c.last_message_at DESC NULLS LAST, c.created_at DESC
$$;

-- Open (or create) my support chat with Tech Faculty.
CREATE OR REPLACE FUNCTION public.app_open_support()
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT id INTO cid FROM public.app_conversations WHERE kind = 'support' AND owner_user_id = auth.uid();
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, title, owner_user_id, created_by)
    VALUES ('support', 'Tech Faculty support', auth.uid(), auth.uid()) RETURNING id INTO cid;
  END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id) VALUES (cid, auth.uid())
  ON CONFLICT DO NOTHING;
  RETURN cid;
END $$;

-- Staff: join a support chat so they get its notifications (they can always read it).
CREATE OR REPLACE FUNCTION public.app_staff_join(p_conv uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role) VALUES (p_conv, auth.uid(), 'moderator')
  ON CONFLICT (conversation_id, user_id) DO UPDATE SET role = 'moderator';
END $$;

-- Staff: start (or reopen) a private chat with one person.
CREATE OR REPLACE FUNCTION public.app_start_direct(p_user uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_user = auth.uid() THEN RAISE EXCEPTION 'Pick someone else'; END IF;
  IF NOT public.is_staff(auth.uid()) THEN
    IF public.app_is_banned(auth.uid()) THEN RAISE EXCEPTION 'You can''t start chats right now'; END IF;
    IF NOT public.is_staff(p_user) AND NOT coalesce((SELECT (value)::text::boolean FROM public.app_settings WHERE key = 'member_chats_enabled'), false) THEN
      RAISE EXCEPTION 'Private chats between members are not available yet. You can chat with the Tech Faculty team and in channels.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.app_user_blocks WHERE (blocker_id = p_user AND blocked_id = auth.uid()) OR (blocker_id = auth.uid() AND blocked_id = p_user)) THEN
      RAISE EXCEPTION 'You can''t chat with this person';
    END IF;
  END IF;
  SELECT c.id INTO cid FROM public.app_conversations c
   WHERE c.kind = 'direct'
     AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
     AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = p_user)
   LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, created_by) VALUES ('direct', auth.uid()) RETURNING id INTO cid;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
    VALUES (cid, auth.uid(), CASE WHEN public.is_staff(auth.uid()) THEN 'moderator' ELSE 'member' END),
           (cid, p_user, CASE WHEN public.is_staff(p_user) THEN 'moderator' ELSE 'member' END);
  END IF;
  RETURN cid;
END $$;

-- Staff: create a channel for an audience and add everyone in it now.
CREATE OR REPLACE FUNCTION public.app_create_channel(p_title text, p_description text, p_audience text, p_staff_only boolean)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  IF coalesce(trim(p_title), '') = '' THEN RAISE EXCEPTION 'Give the channel a name'; END IF;
  INSERT INTO public.app_conversations (kind, title, description, audience, created_by, staff_only_posting)
  VALUES ('channel', left(trim(p_title), 120), nullif(left(trim(coalesce(p_description, '')), 600), ''),
          coalesce(p_audience, 'custom'), auth.uid(), coalesce(p_staff_only, false))
  RETURNING id INTO cid;
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role) VALUES (cid, auth.uid(), 'moderator');
  PERFORM public.app_fill_channel(cid);
  RETURN cid;
END $$;

-- Add everyone in a channel's audience who isn't in it yet (staff, or called by app_create_channel).
CREATE OR REPLACE FUNCTION public.app_fill_channel(p_conv uuid)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE aud text; n integer;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  SELECT audience INTO aud FROM public.app_conversations WHERE id = p_conv AND kind = 'channel';
  IF aud IS NULL OR aud = 'custom' THEN RETURN 0; END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id)
  SELECT p_conv, u.id FROM auth.users u
   WHERE aud = ANY (public.app_user_audiences(u.id))
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- Called by the app on start: join the channels for my audiences, and my support chat.
CREATE OR REPLACE FUNCTION public.app_join_my_channels()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id)
  SELECT c.id, auth.uid() FROM public.app_conversations c
   WHERE c.kind = 'channel' AND c.archived_at IS NULL AND c.audience <> 'custom'
     AND c.audience = ANY (public.app_user_audiences(auth.uid()))
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.app_mark_read(p_conv uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.app_conversation_members SET last_read_at = now()
   WHERE conversation_id = p_conv AND user_id = auth.uid();
  UPDATE public.app_notifications SET read_at = now()
   WHERE user_id = auth.uid() AND read_at IS NULL AND link = '/chat/' || p_conv;
$$;

-- Edit my own message within 15 minutes; delete my own message any time.
CREATE OR REPLACE FUNCTION public.app_edit_message(p_id uuid, p_body text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF coalesce(trim(p_body), '') = '' THEN RAISE EXCEPTION 'Message is empty'; END IF;
  UPDATE public.app_messages SET body = left(trim(p_body), 4000), edited_at = now()
   WHERE id = p_id AND sender_id = auth.uid() AND deleted_at IS NULL AND created_at > now() - interval '15 minutes';
  IF NOT FOUND THEN RAISE EXCEPTION 'You can only edit your own message within 15 minutes'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.app_delete_message(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.app_messages SET body = 'Message deleted', deleted_at = now()
   WHERE id = p_id AND deleted_at IS NULL
     AND (sender_id = auth.uid() OR public.app_is_moderator(conversation_id));
  IF NOT FOUND THEN RAISE EXCEPTION 'Message not found'; END IF;
END $$;

-- Moderation: hide/unhide a message (staff or channel moderator).
CREATE OR REPLACE FUNCTION public.app_hide_message(p_id uuid, p_reason text, p_hide boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE conv uuid;
BEGIN
  SELECT conversation_id INTO conv FROM public.app_messages WHERE id = p_id;
  IF conv IS NULL OR NOT public.app_is_moderator(conv) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_hide THEN
    UPDATE public.app_messages SET hidden_at = now(), hidden_by = auth.uid(), hidden_reason = left(p_reason, 300) WHERE id = p_id;
    UPDATE public.app_message_reports SET status = 'actioned', handled_by = auth.uid(), handled_at = now()
     WHERE message_id = p_id AND status = 'open';
  ELSE
    UPDATE public.app_messages SET hidden_at = NULL, hidden_by = NULL, hidden_reason = NULL WHERE id = p_id;
  END IF;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, target_id, subject, details)
  VALUES (coalesce(auth.email(), 'app'), CASE WHEN p_hide THEN 'app.message_hidden' ELSE 'app.message_unhidden' END,
          'app_messages', p_id::text, NULL, jsonb_build_object('reason', p_reason));
END $$;

-- Moderation: mute a person from posting (hours NULL = until lifted), or lift it.
CREATE OR REPLACE FUNCTION public.app_set_ban(p_user uuid, p_reason text, p_hours integer, p_ban boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  IF public.is_staff(p_user) THEN RAISE EXCEPTION 'Staff cannot be muted here'; END IF;
  IF p_ban THEN
    INSERT INTO public.app_user_bans (user_id, reason, banned_by, until)
    VALUES (p_user, left(p_reason, 300), auth.uid(), CASE WHEN p_hours IS NULL THEN NULL ELSE now() + make_interval(hours => p_hours) END)
    ON CONFLICT (user_id) DO UPDATE SET reason = EXCLUDED.reason, banned_by = EXCLUDED.banned_by, until = EXCLUDED.until, created_at = now();
  ELSE
    DELETE FROM public.app_user_bans WHERE user_id = p_user;
  END IF;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, target_id, subject, details)
  VALUES (coalesce(auth.email(), 'app'), CASE WHEN p_ban THEN 'app.user_muted' ELSE 'app.user_unmuted' END,
          'app_user_bans', p_user::text, NULL, jsonb_build_object('reason', p_reason, 'hours', p_hours));
END $$;

CREATE OR REPLACE FUNCTION public.app_dismiss_report(p_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  UPDATE public.app_message_reports SET status = 'dismissed', handled_by = auth.uid(), handled_at = now() WHERE id = p_id;
END $$;

-- Staff: the moderation queue with the message and both names.
CREATE OR REPLACE FUNCTION public.app_open_reports()
RETURNS TABLE (report_id uuid, reason text, reported_at timestamptz, message_id uuid, conversation_id uuid,
               body text, hidden boolean, sender_id uuid, sender_name text, reporter_name text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  RETURN QUERY
  SELECT r.id, r.reason, r.created_at, m.id, m.conversation_id, m.body, m.hidden_at IS NOT NULL, m.sender_id,
         coalesce(nullif(sp.name, ''), 'Member'), coalesce(nullif(rp.name, ''), 'Member')
    FROM public.app_message_reports r
    JOIN public.app_messages m ON m.id = r.message_id
    LEFT JOIN public.profiles sp ON sp.id = m.sender_id
    LEFT JOIN public.profiles rp ON rp.id = r.reporter_id
   WHERE r.status = 'open'
   ORDER BY r.created_at;
END $$;

-- Messages with sender names (names come from profiles, which members can't read directly).
CREATE OR REPLACE FUNCTION public.app_chat_messages(p_conv uuid, p_before timestamptz DEFAULT NULL, p_limit integer DEFAULT 50)
RETURNS TABLE (id uuid, sender_id uuid, sender_name text, sender_is_staff boolean, body text, reply_to uuid,
               created_at timestamptz, edited_at timestamptz, deleted boolean, hidden boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE staff boolean := public.is_staff(auth.uid());
BEGIN
  IF NOT (staff OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
  SELECT m.id, m.sender_id,
         coalesce(nullif(p.name, ''), 'Member'),
         public.is_staff(m.sender_id),
         CASE WHEN m.hidden_at IS NOT NULL AND NOT staff AND m.sender_id IS DISTINCT FROM auth.uid() THEN '' ELSE m.body END,
         m.reply_to, m.created_at, m.edited_at, m.deleted_at IS NOT NULL, m.hidden_at IS NOT NULL
    FROM public.app_messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
   WHERE m.conversation_id = p_conv
     AND (p_before IS NULL OR m.created_at < p_before)
     AND (staff OR m.hidden_at IS NULL OR m.sender_id = auth.uid())
     AND NOT EXISTS (SELECT 1 FROM public.app_user_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
   ORDER BY m.created_at DESC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$;

-- Staff: send an in-app notification to one person, or to a whole audience.
CREATE OR REPLACE FUNCTION public.app_notify(p_user uuid, p_audience text, p_title text, p_body text, p_link text)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  IF coalesce(trim(p_title), '') = '' THEN RAISE EXCEPTION 'Add a title'; END IF;
  IF p_user IS NOT NULL THEN
    INSERT INTO public.app_notifications (user_id, kind, title, body, link)
    VALUES (p_user, 'staff', left(p_title, 160), left(p_body, 1000), left(p_link, 300));
    RETURN 1;
  END IF;
  INSERT INTO public.app_notifications (user_id, kind, title, body, link)
  SELECT u.id, 'broadcast', left(p_title, 160), left(p_body, 1000), left(p_link, 300)
    FROM auth.users u WHERE coalesce(p_audience, 'everyone') = ANY (public.app_user_audiences(u.id));
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- Staff: find a person to message (name or email).
CREATE OR REPLACE FUNCTION public.app_find_people(p_query text)
RETURNS TABLE (user_id uuid, name text, email text, audiences text[])
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  RETURN QUERY
  SELECT p.id, p.name, p.email, public.app_user_audiences(p.id)
    FROM public.profiles p
   WHERE length(trim(coalesce(p_query, ''))) >= 2
     AND (p.name ILIKE '%' || trim(p_query) || '%' OR p.email ILIKE '%' || trim(p_query) || '%' OR p.faculty_id ILIKE trim(p_query) || '%')
   ORDER BY p.name LIMIT 30;
END $$;

-- Which arms am I in? (drives the app's home screen)
CREATE OR REPLACE FUNCTION public.app_my_audiences()
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.app_user_audiences(auth.uid())
$$;

-- Business arm: my own briefs and quotes, matched by my sign-in email. Never returns the notify token.
CREATE OR REPLACE FUNCTION public.app_my_briefs()
RETURNS TABLE (id uuid, project_title text, company text, status text, quote_amount numeric, quote_note text,
               pay_link_url text, paid_at timestamptz, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.project_title, b.company, b.status, b.quote_amount::numeric, b.quote_note, b.pay_link_url, b.paid_at, b.created_at
    FROM public.business_briefs b
   WHERE auth.email() IS NOT NULL AND lower(b.email) = lower(auth.email())
   ORDER BY b.created_at DESC LIMIT 50
$$;

-- Admin overview numbers for the app's live dashboard.
CREATE OR REPLACE FUNCTION public.app_admin_overview()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  RETURN jsonb_build_object(
    'talents', (SELECT count(DISTINCT lower(email)) FROM public.talent_profiles WHERE email IS NOT NULL),
    'students', (SELECT count(*) FROM public.profiles WHERE faculty_id IS NOT NULL),
    'businesses', (SELECT count(*) FROM public.businesses),
    'tasks_waiting', (SELECT count(*) FROM public.task_claims WHERE status = 'submitted'),
    'tasks_approved_7d', (SELECT count(*) FROM public.task_claims WHERE status IN ('approved','paid') AND status_at > now() - interval '7 days'),
    'class_work_waiting', (SELECT count(*) FROM public.student_deliverables WHERE status = 'submitted'),
    'briefs_new', (SELECT count(*) FROM public.business_briefs WHERE status = 'new'),
    'briefs_7d', (SELECT count(*) FROM public.business_briefs WHERE created_at > now() - interval '7 days'),
    'paid_enrolments_30d', (SELECT count(*) FROM public.enrollments WHERE paid_at > now() - interval '30 days'),
    'reports_open', (SELECT count(*) FROM public.app_message_reports WHERE status = 'open'),
    'support_unanswered', (SELECT count(*) FROM public.app_conversations c WHERE c.kind = 'support' AND c.last_message_at IS NOT NULL
        AND NOT public.is_staff((SELECT m.sender_id FROM public.app_messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1))),
    'muted_users', (SELECT count(*) FROM public.app_user_bans WHERE until IS NULL OR until > now())
  );
END $$;

-- Real account deletion from the app (App Store / Play rule). Removes the sign-in and personal
-- details; pay and enrolment records stay (anonymised) because the law needs them.
CREATE OR REPLACE FUNCTION public.app_delete_my_account()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF public.is_staff(me) THEN RAISE EXCEPTION 'Staff accounts are removed by an admin'; END IF;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, target_id, subject, details)
  VALUES (coalesce(auth.email(), 'app'), 'app.account_deleted', 'auth.users', me::text, NULL, '{}'::jsonb);
  DELETE FROM public.app_device_tokens WHERE user_id = me;
  UPDATE public.talent_profiles
     SET user_id = NULL, is_public = false, phone = NULL, whatsapp = NULL, bio = NULL, intro_video_url = NULL,
         linkedin_url = NULL, github_url = NULL, portfolio_url = NULL, full_name = 'Deleted account'
   WHERE user_id = me;
  UPDATE public.profiles SET name = 'Deleted account', phone = NULL WHERE id = me;
  UPDATE public.talent_profiles SET email = NULL WHERE user_id IS NULL AND full_name = 'Deleted account' AND lower(email) = lower(auth.email());
  DELETE FROM auth.users WHERE id = me;
END $$;

-- The Tech Faculty team people can message (admins and moderators).
CREATE OR REPLACE FUNCTION public.app_team()
RETURNS TABLE (user_id uuid, name text, role text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT DISTINCT ON (r.user_id) r.user_id, coalesce(nullif(p.name, ''), 'Tech Faculty team'),
         CASE WHEN r.role = 'admin' THEN 'Admin' ELSE 'Moderator' END
    FROM public.user_roles r LEFT JOIN public.profiles p ON p.id = r.user_id
   WHERE r.role IN ('admin','recruiter') AND auth.uid() IS NOT NULL
   ORDER BY r.user_id, r.role
$$;

-- My switches: rules accepted, member chats on/off.
CREATE OR REPLACE FUNCTION public.app_my_settings()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'rules_accepted', EXISTS (SELECT 1 FROM public.app_rules_accepted WHERE user_id = auth.uid()),
    'member_chats_enabled', coalesce((SELECT (value)::text::boolean FROM public.app_settings WHERE key = 'member_chats_enabled'), false),
    'muted', public.app_is_banned(auth.uid()))
$$;

CREATE OR REPLACE FUNCTION public.app_accept_rules()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.app_rules_accepted (user_id) VALUES (auth.uid())
  ON CONFLICT (user_id) DO UPDATE SET accepted_at = now();
$$;

-- Block or unblock a person. Blocking also files a report to staff when a message is given.
CREATE OR REPLACE FUNCTION public.app_block_user(p_user uuid, p_block boolean DEFAULT true)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR p_user IS NULL OR p_user = auth.uid() THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_block THEN
    INSERT INTO public.app_user_blocks (blocker_id, blocked_id) VALUES (auth.uid(), p_user) ON CONFLICT DO NOTHING;
  ELSE
    DELETE FROM public.app_user_blocks WHERE blocker_id = auth.uid() AND blocked_id = p_user;
  END IF;
END $$;

-- Staff: open a project chat for a business with its project manager.
CREATE OR REPLACE FUNCTION public.app_create_project_chat(p_title text, p_business_user uuid, p_manager uuid, p_description text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  IF coalesce(trim(p_title), '') = '' THEN RAISE EXCEPTION 'Name the project'; END IF;
  IF p_business_user IS NULL THEN RAISE EXCEPTION 'Pick the business contact'; END IF;
  INSERT INTO public.app_conversations (kind, title, description, owner_user_id, created_by)
  VALUES ('project', left(trim(p_title), 120), nullif(left(trim(coalesce(p_description, '')), 600), ''), p_business_user, auth.uid())
  RETURNING id INTO cid;
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role) VALUES
    (cid, auth.uid(), 'moderator'), (cid, p_business_user, 'member')
  ON CONFLICT DO NOTHING;
  IF p_manager IS NOT NULL THEN
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role) VALUES (cid, p_manager, 'moderator')
    ON CONFLICT (conversation_id, user_id) DO UPDATE SET role = 'moderator';
  END IF;
  INSERT INTO public.app_notifications (user_id, kind, title, body, link)
  VALUES (p_business_user, 'project', 'Your project chat is open', left(trim(p_title), 160), '/chat/' || cid);
  RETURN cid;
END $$;

-- Staff: switch member-to-member private chats on or off.
CREATE OR REPLACE FUNCTION public.app_set_member_chats(p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  INSERT INTO public.app_settings (key, value, updated_by) VALUES ('member_chats_enabled', to_jsonb(coalesce(p_on, false)), auth.uid())
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_by = EXCLUDED.updated_by, updated_at = now();
END $$;

REVOKE ALL ON FUNCTION public.app_team(), public.app_my_settings(), public.app_accept_rules(), public.app_block_user(uuid, boolean),
  public.app_create_project_chat(text, uuid, uuid, text), public.app_set_member_chats(boolean), public.app_filter_message() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_team(), public.app_my_settings(), public.app_accept_rules(), public.app_block_user(uuid, boolean),
  public.app_create_project_chat(text, uuid, uuid, text), public.app_set_member_chats(boolean) TO authenticated;

REVOKE ALL ON FUNCTION public.app_my_conversations(), public.app_open_support(), public.app_staff_join(uuid),
  public.app_start_direct(uuid), public.app_create_channel(text, text, text, boolean), public.app_fill_channel(uuid),
  public.app_join_my_channels(), public.app_mark_read(uuid), public.app_edit_message(uuid, text),
  public.app_delete_message(uuid), public.app_hide_message(uuid, text, boolean), public.app_set_ban(uuid, text, integer, boolean),
  public.app_dismiss_report(uuid), public.app_open_reports(), public.app_chat_messages(uuid, timestamptz, integer),
  public.app_notify(uuid, text, text, text, text), public.app_find_people(text), public.app_my_audiences(),
  public.app_my_briefs(), public.app_admin_overview(), public.app_delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_my_conversations(), public.app_open_support(), public.app_staff_join(uuid),
  public.app_start_direct(uuid), public.app_create_channel(text, text, text, boolean), public.app_fill_channel(uuid),
  public.app_join_my_channels(), public.app_mark_read(uuid), public.app_edit_message(uuid, text),
  public.app_delete_message(uuid), public.app_hide_message(uuid, text, boolean), public.app_set_ban(uuid, text, integer, boolean),
  public.app_dismiss_report(uuid), public.app_open_reports(), public.app_chat_messages(uuid, timestamptz, integer),
  public.app_notify(uuid, text, text, text, text), public.app_find_people(text), public.app_my_audiences(),
  public.app_my_briefs(), public.app_admin_overview(), public.app_delete_my_account() TO authenticated;

-- Starter channels (people join their arm's channels when they open the app).
INSERT INTO public.app_conversations (kind, title, description, audience, staff_only_posting)
SELECT v.kind, v.title, v.description, v.audience, v.staff_only
  FROM (VALUES
    ('channel', 'Tech Faculty news', 'Updates from the Tech Faculty team', 'everyone', true),
    ('channel', 'Talents lounge', 'Talk with other talents: tips, questions and wins. Be kind; our community rules apply.', 'talents', false),
    ('channel', 'Students lounge', 'Talk with other students about your classes. Our community rules apply.', 'students', false)
  ) AS v(kind, title, description, audience, staff_only)
 WHERE NOT EXISTS (SELECT 1 FROM public.app_conversations c WHERE c.kind = 'channel' AND c.title = v.title);

-- Live updates in the app.
ALTER PUBLICATION supabase_realtime ADD TABLE public.app_messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.app_notifications;
