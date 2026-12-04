-- lovable-cron-fallback-reviewed: owner-supplied migration; saved-message reminders are time-based, 5-minute cadence chosen by the owner
-- Slack-grade workspace for the app (Bill, 4 Dec 2026): threads, @mentions, saved messages, status,
-- a channel directory with join/leave, and the starter channels (#general, skill channels).
-- Additive: older app builds keep working (app_chat_messages only gains columns).

-- ---------- Threads, mentions ----------
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS thread_root uuid REFERENCES public.app_messages(id) ON DELETE CASCADE;
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS also_in_channel boolean NOT NULL DEFAULT false;
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS reply_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS last_reply_at timestamptz;
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS mentions uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS mention_all boolean NOT NULL DEFAULT false;
ALTER TABLE public.app_messages DROP CONSTRAINT IF EXISTS app_messages_mentions_max;
ALTER TABLE public.app_messages ADD CONSTRAINT app_messages_mentions_max CHECK (cardinality(mentions) <= 20);
CREATE INDEX IF NOT EXISTS app_messages_thread_idx ON public.app_messages (thread_root, created_at) WHERE thread_root IS NOT NULL;

-- A thread reply must sit in the same chat as its root, one level deep; @all only for moderators.
CREATE OR REPLACE FUNCTION public.app_check_thread()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE root public.app_messages%ROWTYPE;
BEGIN
  IF NEW.thread_root IS NOT NULL THEN
    SELECT * INTO root FROM public.app_messages WHERE id = NEW.thread_root;
    IF root.id IS NULL OR root.conversation_id <> NEW.conversation_id OR root.thread_root IS NOT NULL THEN
      RAISE EXCEPTION 'Reply in a thread of this chat';
    END IF;
  END IF;
  IF NEW.mention_all AND NEW.sender_id IS NOT NULL AND NOT (public.is_staff(NEW.sender_id) OR EXISTS (
       SELECT 1 FROM public.app_conversation_members WHERE conversation_id = NEW.conversation_id
          AND user_id = NEW.sender_id AND role = 'moderator')) THEN
    NEW.mention_all := false;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_check_thread ON public.app_messages;
CREATE TRIGGER app_check_thread BEFORE INSERT ON public.app_messages
  FOR EACH ROW EXECUTE FUNCTION public.app_check_thread();

-- After a reply: bump the root's counts. After a mention: tell the people mentioned.
CREATE OR REPLACE FUNCTION public.app_after_workspace_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE who text; c public.app_conversations%ROWTYPE;
BEGIN
  BEGIN
    IF NEW.thread_root IS NOT NULL THEN
      UPDATE public.app_messages SET reply_count = reply_count + 1, last_reply_at = greatest(coalesce(last_reply_at, NEW.created_at), NEW.created_at)
       WHERE id = NEW.thread_root;
      -- People already in the thread (and its author) hear about new replies.
      INSERT INTO public.app_notifications (user_id, kind, title, body, link)
      SELECT DISTINCT u, 'thread', 'New reply in a thread', left(NEW.body, 200), '/chat/' || NEW.conversation_id || '?thread=' || NEW.thread_root
        FROM (SELECT sender_id AS u FROM public.app_messages WHERE id = NEW.thread_root
              UNION SELECT sender_id FROM public.app_messages WHERE thread_root = NEW.thread_root) t
       WHERE u IS NOT NULL AND u IS DISTINCT FROM NEW.sender_id
         AND NOT EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.conversation_id = NEW.conversation_id AND m.user_id = u AND m.muted)
         AND NOT (u = ANY (NEW.mentions));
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
DROP TRIGGER IF EXISTS app_after_workspace_message ON public.app_messages;
CREATE TRIGGER app_after_workspace_message AFTER INSERT ON public.app_messages
  FOR EACH ROW EXECUTE FUNCTION public.app_after_workspace_message();

-- ---------- Saved messages ----------
CREATE TABLE IF NOT EXISTS public.app_saved_messages (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  message_id uuid NOT NULL REFERENCES public.app_messages(id) ON DELETE CASCADE,
  remind_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, message_id)
);
ALTER TABLE public.app_saved_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app saved own" ON public.app_saved_messages;
CREATE POLICY "app saved own" ON public.app_saved_messages FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_saved_messages TO authenticated;

CREATE OR REPLACE FUNCTION public.app_save_message(p_id uuid, p_save boolean DEFAULT true, p_remind_at timestamptz DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  SELECT conversation_id INTO cid FROM public.app_messages WHERE id = p_id;
  IF cid IS NULL OR NOT (public.app_is_member(cid) OR public.is_staff(auth.uid())) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF p_save THEN
    INSERT INTO public.app_saved_messages (user_id, message_id, remind_at) VALUES (auth.uid(), p_id, p_remind_at)
    ON CONFLICT (user_id, message_id) DO UPDATE SET remind_at = EXCLUDED.remind_at;
  ELSE
    DELETE FROM public.app_saved_messages WHERE user_id = auth.uid() AND message_id = p_id;
  END IF;
  RETURN p_save;
END $$;

CREATE OR REPLACE FUNCTION public.app_my_saved()
RETURNS TABLE (message_id uuid, conversation_id uuid, chat_title text, sender_name text, body text,
               attachments jsonb, created_at timestamptz, saved_at timestamptz, remind_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.conversation_id, coalesce(c.title, public.app_desk_label(c.desk), 'Chat'),
         coalesce(m.author_label, nullif(p.name, ''), public.app_desk_label(c.desk), 'Tech Faculty'),
         CASE WHEN m.deleted_at IS NOT NULL THEN 'Message deleted' ELSE m.body END,
         CASE WHEN m.deleted_at IS NOT NULL THEN '[]'::jsonb ELSE m.attachments END,
         m.created_at, s.created_at, s.remind_at
    FROM public.app_saved_messages s
    JOIN public.app_messages m ON m.id = s.message_id
    JOIN public.app_conversations c ON c.id = m.conversation_id
    LEFT JOIN public.profiles p ON p.id = m.sender_id
   WHERE s.user_id = auth.uid()
   ORDER BY s.created_at DESC
   LIMIT 300
$$;

-- Saved-message reminders become notifications (checked every 5 minutes).
CREATE OR REPLACE FUNCTION public.app_send_save_reminders()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  WITH due AS (
    UPDATE public.app_saved_messages s SET remind_at = NULL
     WHERE s.remind_at IS NOT NULL AND s.remind_at <= now()
    RETURNING s.user_id, s.message_id)
  INSERT INTO public.app_notifications (user_id, kind, title, body, link)
  SELECT d.user_id, 'reminder', 'Reminder', left(m.body, 200), '/chat/' || m.conversation_id
    FROM due d JOIN public.app_messages m ON m.id = d.message_id;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

-- ---------- Status and presence ----------
CREATE TABLE IF NOT EXISTS public.app_user_status (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  emoji text CHECK (char_length(emoji) <= 16),
  text text CHECK (char_length(text) <= 100),
  clear_at timestamptz,
  dnd_until timestamptz,
  last_seen_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_user_status ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app status read" ON public.app_user_status;
CREATE POLICY "app status read" ON public.app_user_status FOR SELECT TO authenticated USING (true);
GRANT SELECT ON public.app_user_status TO authenticated;

CREATE OR REPLACE FUNCTION public.app_set_status(p_emoji text, p_text text, p_clear_at timestamptz DEFAULT NULL, p_dnd_until timestamptz DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO public.app_user_status (user_id, emoji, text, clear_at, dnd_until, updated_at)
  VALUES (auth.uid(), nullif(left(trim(coalesce(p_emoji, '')), 16), ''), nullif(left(trim(coalesce(p_text, '')), 100), ''), p_clear_at, p_dnd_until, now())
  ON CONFLICT (user_id) DO UPDATE SET emoji = EXCLUDED.emoji, text = EXCLUDED.text, clear_at = EXCLUDED.clear_at,
    dnd_until = EXCLUDED.dnd_until, updated_at = now();
END $$;

CREATE OR REPLACE FUNCTION public.app_seen()
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.app_user_status (user_id, last_seen_at) VALUES (auth.uid(), now())
  ON CONFLICT (user_id) DO UPDATE SET last_seen_at = now(),
    emoji = CASE WHEN app_user_status.clear_at IS NOT NULL AND app_user_status.clear_at < now() THEN NULL ELSE app_user_status.emoji END,
    text = CASE WHEN app_user_status.clear_at IS NOT NULL AND app_user_status.clear_at < now() THEN NULL ELSE app_user_status.text END;
$$;

-- ---------- Channel directory ----------
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS auto_join boolean NOT NULL DEFAULT true;
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS topic text CHECK (char_length(topic) <= 250);
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS emoji text CHECK (char_length(emoji) <= 16);
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS slug text CHECK (slug ~ '^[a-z0-9-]{2,40}$');
CREATE UNIQUE INDEX IF NOT EXISTS app_conversations_slug ON public.app_conversations (slug) WHERE slug IS NOT NULL;

-- Auto-join only channels marked auto_join; the rest are opt-in from the directory.
CREATE OR REPLACE FUNCTION public.app_join_my_channels()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL THEN RETURN 0; END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id)
  SELECT c.id, auth.uid() FROM public.app_conversations c
   WHERE c.kind = 'channel' AND c.archived_at IS NULL AND c.audience <> 'custom' AND c.auto_join
     AND c.audience = ANY (public.app_user_audiences(auth.uid()))
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

CREATE OR REPLACE FUNCTION public.app_channel_directory()
RETURNS TABLE (id uuid, title text, slug text, emoji text, description text, topic text, audience text,
               members integer, joined boolean, last_message_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.title, c.slug, c.emoji, c.description, c.topic, c.audience,
         (SELECT count(*)::int FROM public.app_conversation_members m WHERE m.conversation_id = c.id),
         EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.conversation_id = c.id AND m.user_id = auth.uid()),
         c.last_message_at
    FROM public.app_conversations c
   WHERE c.kind = 'channel' AND c.archived_at IS NULL
     AND (public.is_staff(auth.uid()) OR (c.audience <> 'custom' AND c.audience = ANY (public.app_user_audiences(auth.uid()))))
   ORDER BY c.auto_join DESC, c.title
$$;

CREATE OR REPLACE FUNCTION public.app_join_channel(p_conv uuid, p_join boolean DEFAULT true)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.app_conversations%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT * INTO c FROM public.app_conversations WHERE id = p_conv AND kind = 'channel' AND archived_at IS NULL;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Channel not found'; END IF;
  IF p_join THEN
    IF NOT (public.is_staff(auth.uid()) OR (c.audience <> 'custom' AND c.audience = ANY (public.app_user_audiences(auth.uid())))) THEN
      RAISE EXCEPTION 'This channel is not open for your account';
    END IF;
    INSERT INTO public.app_conversation_members (conversation_id, user_id) VALUES (p_conv, auth.uid()) ON CONFLICT DO NOTHING;
  ELSE
    IF c.audience = 'everyone' AND c.staff_only_posting THEN RAISE EXCEPTION 'Announcements stay on for everyone'; END IF;
    DELETE FROM public.app_conversation_members WHERE conversation_id = p_conv AND user_id = auth.uid() AND role = 'member';
  END IF;
  RETURN p_join;
END $$;

CREATE OR REPLACE FUNCTION public.app_set_channel_topic(p_conv uuid, p_topic text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.app_is_moderator(p_conv) THEN RAISE EXCEPTION 'Moderators only'; END IF;
  UPDATE public.app_conversations SET topic = nullif(left(trim(coalesce(p_topic, '')), 250), '') WHERE id = p_conv AND kind = 'channel';
END $$;

-- People in a chat, for @mention suggestions and the members list.
CREATE OR REPLACE FUNCTION public.app_chat_members(p_conv uuid, p_query text DEFAULT NULL)
RETURNS TABLE (user_id uuid, name text, role text, is_staff boolean, status_emoji text, status_text text, last_seen_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT (public.is_staff(auth.uid()) OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  RETURN QUERY
  SELECT m.user_id, coalesce(nullif(p.name, ''), 'Member'), m.role, public.is_staff(m.user_id),
         s.emoji, s.text, s.last_seen_at
    FROM public.app_conversation_members m
    LEFT JOIN public.profiles p ON p.id = m.user_id
    LEFT JOIN public.app_user_status s ON s.user_id = m.user_id
   WHERE m.conversation_id = p_conv
     AND (coalesce(trim(p_query), '') = '' OR strpos(lower(coalesce(p.name, '')), lower(trim(p_query))) > 0)
   ORDER BY (m.role = 'moderator') DESC, s.last_seen_at DESC NULLS LAST, p.name
   LIMIT 50;
END $$;

-- ---------- Messages with threads ----------
DROP FUNCTION IF EXISTS public.app_chat_messages(uuid, timestamptz, integer);
CREATE FUNCTION public.app_chat_messages(p_conv uuid, p_before timestamptz DEFAULT NULL, p_limit integer DEFAULT 50)
RETURNS TABLE (id uuid, sender_id uuid, sender_name text, sender_is_staff boolean, body text, reply_to uuid,
               created_at timestamptz, edited_at timestamptz, deleted boolean, hidden boolean, source text,
               attachments jsonb, body_auto boolean, pinned boolean, reactions jsonb, reply_preview jsonb,
               thread_root uuid, reply_count integer, last_reply_at timestamptz, mentions uuid[], saved boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY SELECT * FROM public.app_chat_messages_x(p_conv, NULL, p_before, p_limit);
END $$;

-- Shared body: p_thread NULL = the chat (thread replies hidden unless also sent to the chat);
-- p_thread set = that thread's root plus its replies, oldest first.
CREATE OR REPLACE FUNCTION public.app_chat_messages_x(p_conv uuid, p_thread uuid, p_before timestamptz, p_limit integer)
RETURNS TABLE (id uuid, sender_id uuid, sender_name text, sender_is_staff boolean, body text, reply_to uuid,
               created_at timestamptz, edited_at timestamptz, deleted boolean, hidden boolean, source text,
               attachments jsonb, body_auto boolean, pinned boolean, reactions jsonb, reply_preview jsonb,
               thread_root uuid, reply_count integer, last_reply_at timestamptz, mentions uuid[], saved boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE staff boolean := public.is_staff(auth.uid()); d text;
BEGIN
  IF NOT (staff OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT desk INTO d FROM public.app_conversations WHERE app_conversations.id = p_conv;
  RETURN QUERY
  SELECT m.id, m.sender_id,
         CASE WHEN m.author_label IS NOT NULL THEN m.author_label
              WHEN m.sender_id IS NULL THEN coalesce(public.app_desk_label(d), 'Tech Faculty')
              ELSE coalesce(nullif(p.name, ''), 'Member') END,
         m.sender_id IS NULL OR public.is_staff(m.sender_id),
         CASE WHEN m.hidden_at IS NOT NULL AND NOT staff AND m.sender_id IS DISTINCT FROM auth.uid() THEN '' ELSE m.body END,
         m.reply_to, m.created_at, m.edited_at, m.deleted_at IS NOT NULL, m.hidden_at IS NOT NULL, m.source,
         CASE WHEN m.deleted_at IS NOT NULL OR (m.hidden_at IS NOT NULL AND NOT staff AND m.sender_id IS DISTINCT FROM auth.uid())
              THEN '[]'::jsonb ELSE m.attachments END,
         m.body_auto,
         m.pinned_at IS NOT NULL,
         coalesce((SELECT jsonb_agg(jsonb_build_object('emoji', r.emoji, 'count', r.n, 'mine', r.mine) ORDER BY r.first)
                     FROM (SELECT x.emoji, count(*)::int AS n, bool_or(x.user_id = auth.uid()) AS mine, min(x.created_at) AS first
                             FROM public.app_message_reactions x WHERE x.message_id = m.id GROUP BY x.emoji) r), '[]'::jsonb),
         (SELECT jsonb_build_object('id', q.id,
                   'sender_name', CASE WHEN q.author_label IS NOT NULL THEN q.author_label
                                       WHEN q.sender_id IS NULL THEN coalesce(public.app_desk_label(d), 'Tech Faculty')
                                       ELSE coalesce(nullif(qp.name, ''), 'Member') END,
                   'body', CASE WHEN q.deleted_at IS NOT NULL THEN 'Message deleted'
                                WHEN q.hidden_at IS NOT NULL AND NOT staff THEN 'Hidden message'
                                ELSE left(q.body, 160) END)
            FROM public.app_messages q LEFT JOIN public.profiles qp ON qp.id = q.sender_id
           WHERE q.id = m.reply_to AND q.conversation_id = m.conversation_id),
         m.thread_root, m.reply_count, m.last_reply_at, m.mentions,
         EXISTS (SELECT 1 FROM public.app_saved_messages s WHERE s.user_id = auth.uid() AND s.message_id = m.id)
    FROM public.app_messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
   WHERE m.conversation_id = p_conv
     AND (CASE WHEN p_thread IS NULL THEN (m.thread_root IS NULL OR m.also_in_channel)
               ELSE (m.id = p_thread OR m.thread_root = p_thread) END)
     AND (p_before IS NULL OR m.created_at < p_before)
     AND (staff OR m.hidden_at IS NULL OR m.sender_id = auth.uid())
     AND NOT EXISTS (SELECT 1 FROM public.app_user_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
   ORDER BY CASE WHEN p_thread IS NULL THEN m.created_at END DESC, m.created_at ASC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$;

CREATE OR REPLACE FUNCTION public.app_thread_messages(p_root uuid)
RETURNS TABLE (id uuid, sender_id uuid, sender_name text, sender_is_staff boolean, body text, reply_to uuid,
               created_at timestamptz, edited_at timestamptz, deleted boolean, hidden boolean, source text,
               attachments jsonb, body_auto boolean, pinned boolean, reactions jsonb, reply_preview jsonb,
               thread_root uuid, reply_count integer, last_reply_at timestamptz, mentions uuid[], saved boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  SELECT conversation_id INTO cid FROM public.app_messages WHERE app_messages.id = p_root;
  IF cid IS NULL THEN RAISE EXCEPTION 'Thread not found'; END IF;
  RETURN QUERY SELECT * FROM public.app_chat_messages_x(cid, p_root, NULL, 200);
END $$;

-- Threads I'm part of, newest activity first (the Threads view).
CREATE OR REPLACE FUNCTION public.app_my_threads()
RETURNS TABLE (root_id uuid, conversation_id uuid, chat_title text, root_body text, reply_count integer,
               last_reply_at timestamptz, unread boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, r.conversation_id, coalesce(c.title, public.app_desk_label(c.desk), 'Chat'), left(r.body, 200),
         r.reply_count, r.last_reply_at,
         r.last_reply_at > coalesce(me.last_read_at, '-infinity')
    FROM public.app_messages r
    JOIN public.app_conversations c ON c.id = r.conversation_id
    JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
   WHERE r.reply_count > 0 AND r.deleted_at IS NULL
     AND (r.sender_id = auth.uid() OR EXISTS (SELECT 1 FROM public.app_messages x WHERE x.thread_root = r.id AND x.sender_id = auth.uid())
          OR auth.uid() = ANY (r.mentions))
   ORDER BY r.last_reply_at DESC
   LIMIT 100
$$;

-- Mentions of me, newest first (the Mentions view).
CREATE OR REPLACE FUNCTION public.app_my_mentions()
RETURNS TABLE (message_id uuid, conversation_id uuid, thread_root uuid, chat_title text, sender_name text, body text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.conversation_id, m.thread_root, coalesce(c.title, public.app_desk_label(c.desk), 'Chat'),
         coalesce(nullif(p.name, ''), 'Member'), left(m.body, 300), m.created_at
    FROM public.app_messages m
    JOIN public.app_conversations c ON c.id = m.conversation_id
    JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
    LEFT JOIN public.profiles p ON p.id = m.sender_id
   WHERE m.deleted_at IS NULL AND m.hidden_at IS NULL
     AND (auth.uid() = ANY (m.mentions) OR m.mention_all)
     AND m.sender_id IS DISTINCT FROM auth.uid()
   ORDER BY m.created_at DESC
   LIMIT 100
$$;

-- ---------- Starter channels ----------
UPDATE public.app_conversations SET slug = 'announcements', emoji = '📣' WHERE kind = 'channel' AND title = 'Tech Faculty news' AND slug IS NULL;
UPDATE public.app_conversations SET slug = 'talents-general', emoji = '💼' WHERE kind = 'channel' AND title = 'Talents lounge' AND slug IS NULL;
UPDATE public.app_conversations SET slug = 'students-general', emoji = '🎓' WHERE kind = 'channel' AND title = 'Students lounge' AND slug IS NULL;

INSERT INTO public.app_conversations (kind, title, slug, emoji, description, audience, staff_only_posting, auto_join)
SELECT 'channel', v.title, v.slug, v.emoji, v.descr, v.aud, false, v.auto
  FROM (VALUES
    ('General', 'general', '👋', 'Everyone at Tech Faculty: say hello, share wins and ask general questions. Our community rules apply.', 'everyone', true),
    ('Writers and content', 'writers', '✍️', 'Writing, copy, blogs, captions and transcription tasks: tips and questions.', 'talents', false),
    ('Design', 'design', '🎨', 'Flyers, UI, brand work and design tasks.', 'talents', false),
    ('Developers', 'developers', '💻', 'Web, mobile, testing and code tasks.', 'talents', false),
    ('Sales and marketing', 'sales-marketing', '📈', 'Field sales, lead finding, social media and ads.', 'talents', false),
    ('Video creators', 'video-creators', '🎬', 'UGC and product videos: what gets approved, filming tips.', 'talents', false),
    ('AI data and languages', 'ai-data', '🤖', 'AI training data, annotation, transcription and language tasks.', 'talents', false),
    ('Study help', 'study-help', '📚', 'Ask other students about classes, assignments and tools.', 'students', false)
  ) AS v(title, slug, emoji, descr, aud, auto)
 WHERE NOT EXISTS (SELECT 1 FROM public.app_conversations c WHERE c.slug = v.slug);

-- ---------- Grants, schedule ----------
REVOKE ALL ON FUNCTION public.app_save_message(uuid, boolean, timestamptz), public.app_my_saved(), public.app_set_status(text, text, timestamptz, timestamptz),
  public.app_seen(), public.app_channel_directory(), public.app_join_channel(uuid, boolean), public.app_set_channel_topic(uuid, text),
  public.app_chat_members(uuid, text), public.app_chat_messages(uuid, timestamptz, integer), public.app_chat_messages_x(uuid, uuid, timestamptz, integer),
  public.app_thread_messages(uuid), public.app_my_threads(), public.app_my_mentions(), public.app_send_save_reminders() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_save_message(uuid, boolean, timestamptz), public.app_my_saved(), public.app_set_status(text, text, timestamptz, timestamptz),
  public.app_seen(), public.app_channel_directory(), public.app_join_channel(uuid, boolean), public.app_set_channel_topic(uuid, text),
  public.app_chat_members(uuid, text), public.app_chat_messages(uuid, timestamptz, integer), public.app_chat_messages_x(uuid, uuid, timestamptz, integer),
  public.app_thread_messages(uuid), public.app_my_threads(), public.app_my_mentions() TO authenticated;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'app_user_status') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.app_user_status;
  END IF;
END $$;

DO $$ BEGIN
  PERFORM cron.unschedule('app-save-reminders');
EXCEPTION WHEN others THEN NULL; END $$;
SELECT cron.schedule('app-save-reminders', '*/5 * * * *', $cron$ SELECT public.app_send_save_reminders(); $cron$);
