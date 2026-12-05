-- TF Work notification choices, like Slack (Bill, 5 Dec 2026: "I prefer to get DMs and maybe not channels ...
-- notifications from some channels and not some"). Additive.
--   * Preferences, "Notify me about": all new messages / DMs, mentions and replies (default, as now) / nothing.
--   * Each channel or DM: use my default / every new message / only @mentions and replies / nothing (muted).
--   * Phone alert titles use the person's TF Work name (their Slack name), never the full website name.
-- Messages copied from Slack still never send alerts (only messages written in TF Work do).

ALTER TABLE public.app_notify_prefs ADD COLUMN IF NOT EXISTS level text NOT NULL DEFAULT 'mentions';
DO $$ BEGIN
  ALTER TABLE public.app_notify_prefs ADD CONSTRAINT app_notify_prefs_level_check CHECK (level IN ('all', 'mentions', 'nothing'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- NULL = follow the Preferences choice; 'all' or 'mentions' = this chat's own choice. "Nothing" stays the muted flag.
ALTER TABLE public.app_conversation_members ADD COLUMN IF NOT EXISTS notify text;
DO $$ BEGIN
  ALTER TABLE public.app_conversation_members ADD CONSTRAINT app_conversation_members_notify_check CHECK (notify IN ('all', 'mentions'));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- New channel posts are a chat alert, so they follow the "chats" switch on the website too.
CREATE OR REPLACE FUNCTION public.app_notify_category(p_kind text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_kind IN ('message','project','staff','channel_post') THEN 'chats'
    WHEN p_kind IN ('mention','thread','everyone','channel','reaction') THEN 'mentions'
    WHEN p_kind = 'reminder' THEN 'reminders'
    WHEN p_kind = 'broadcast' THEN 'news'
    ELSE 'money'
  END
$$;

-- "Nothing" in Preferences: no phone alerts for chats, mentions or replies (they still show in Activity).
CREATE OR REPLACE FUNCTION public.app_push_allowed(p_user uuid, p_kind text, p_at timestamptz DEFAULT now())
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r app_notify_prefs%ROWTYPE;
  h int;
BEGIN
  IF EXISTS (SELECT 1 FROM app_user_status s WHERE s.user_id = p_user AND s.dnd_until IS NOT NULL AND s.dnd_until > p_at) THEN
    RETURN false;
  END IF;
  SELECT * INTO r FROM app_notify_prefs WHERE user_id = p_user;
  IF NOT FOUND THEN RETURN true; END IF;
  IF r.level = 'nothing' AND app_notify_category(p_kind) IN ('chats', 'mentions') THEN RETURN false; END IF;
  IF app_notify_category(p_kind) = ANY (r.muted) THEN RETURN false; END IF;
  IF r.quiet_from IS NOT NULL AND r.quiet_to IS NOT NULL AND r.quiet_from <> r.quiet_to THEN
    h := extract(hour FROM (p_at AT TIME ZONE 'UTC') + make_interval(mins => r.utc_offset_min))::int;
    IF r.quiet_from < r.quiet_to THEN
      IF h >= r.quiet_from AND h < r.quiet_to THEN RETURN false; END IF;
    ELSE
      IF h >= r.quiet_from OR h < r.quiet_to THEN RETURN false; END IF;
    END IF;
  END IF;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.app_push_allowed(uuid, text, timestamptz) FROM PUBLIC, anon, authenticated;

-- My choices: the Preferences level, and one chat's level ('default', 'all', 'mentions' or 'nothing').
CREATE OR REPLACE FUNCTION public.app_work_notify(p_conv uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'level', coalesce((SELECT n.level FROM public.app_notify_prefs n WHERE n.user_id = auth.uid()), 'mentions'),
    'chat', (SELECT CASE WHEN m.muted THEN 'nothing' ELSE coalesce(m.notify, 'default') END
               FROM public.app_conversation_members m
              WHERE p_conv IS NOT NULL AND m.conversation_id = p_conv AND m.user_id = auth.uid()))
  WHERE auth.uid() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.app_work_notify(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_notify(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.app_work_set_notify_level(p_level text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_level NOT IN ('all', 'mentions', 'nothing') THEN RAISE EXCEPTION 'Pick all, mentions or nothing'; END IF;
  INSERT INTO public.app_notify_prefs (user_id, level, updated_at) VALUES (auth.uid(), p_level, now())
  ON CONFLICT (user_id) DO UPDATE SET level = EXCLUDED.level, updated_at = now();
  RETURN p_level;
END $$;
REVOKE ALL ON FUNCTION public.app_work_set_notify_level(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_set_notify_level(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.app_work_set_chat_notify(p_conv uuid, p_level text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_level NOT IN ('default', 'all', 'mentions', 'nothing') THEN RAISE EXCEPTION 'Pick default, all, mentions or nothing'; END IF;
  UPDATE public.app_conversation_members
     SET muted = (p_level = 'nothing'),
         notify = CASE WHEN p_level IN ('all', 'mentions') THEN p_level END
   WHERE conversation_id = p_conv AND user_id = auth.uid();
  IF NOT FOUND THEN RAISE EXCEPTION 'You are not in this chat'; END IF;
  RETURN p_level;
END $$;
REVOKE ALL ON FUNCTION public.app_work_set_chat_notify(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_set_chat_notify(uuid, text) TO authenticated;

-- After a message: as 20261204000000, plus TF Work names in alert titles, plus "every new message" for channels.
CREATE OR REPLACE FUNCTION public.app_after_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.app_conversations%ROWTYPE;
  sender_name text;
BEGIN
  SELECT * INTO c FROM public.app_conversations WHERE id = NEW.conversation_id;
  UPDATE public.app_conversations
     SET last_message_at = NEW.created_at, last_message_preview = left(NEW.body, 140)
   WHERE id = NEW.conversation_id AND (last_message_at IS NULL OR last_message_at <= NEW.created_at);
  IF NEW.sender_id IS NOT NULL THEN
    UPDATE public.app_conversation_members SET last_read_at = greatest(last_read_at, NEW.created_at)
     WHERE conversation_id = NEW.conversation_id AND user_id = NEW.sender_id;
  END IF;

  IF NEW.source NOT IN ('app','system') THEN RETURN NEW; END IF;

  IF NEW.sender_id IS NULL OR public.is_staff(NEW.sender_id) THEN
    sender_name := coalesce(NEW.author_label, CASE WHEN c.desk IS NOT NULL THEN public.app_desk_label(c.desk) ELSE 'Tech Faculty' END);
  ELSE
    sender_name := public.app_work_name(NEW.sender_id);
  END IF;

  IF c.kind IN ('direct','support','submission') THEN
    INSERT INTO public.app_notifications (user_id, kind, title, body, link)
    SELECT m.user_id, 'message', coalesce(sender_name, 'New message'), left(NEW.body, 200), '/chat/' || NEW.conversation_id
      FROM public.app_conversation_members m
     WHERE m.conversation_id = NEW.conversation_id AND m.user_id IS DISTINCT FROM NEW.sender_id AND NOT m.muted;
  ELSIF c.kind = 'channel' AND NEW.thread_root IS NULL THEN
    -- Channel posts alert only people who chose "every new message" for this channel, or "all new messages"
    -- in Preferences without a choice for this channel. Mentioned people already get a mention alert.
    BEGIN
      INSERT INTO public.app_notifications (user_id, kind, title, body, link)
      SELECT m.user_id, 'channel_post', coalesce(sender_name, 'New message') || ' in #' || coalesce(c.title, 'channel'),
             left(NEW.body, 200), '/chat/' || NEW.conversation_id
        FROM public.app_conversation_members m
        LEFT JOIN public.app_notify_prefs n ON n.user_id = m.user_id
       WHERE m.conversation_id = NEW.conversation_id AND m.user_id IS DISTINCT FROM NEW.sender_id AND NOT m.muted
         AND coalesce(m.notify, CASE WHEN n.level = 'all' THEN 'all' ELSE 'mentions' END) = 'all'
         AND NOT (m.user_id = ANY (coalesce(NEW.mentions, '{}')))
         AND NOT coalesce(NEW.mention_all, false)
       LIMIT 5000;
    EXCEPTION WHEN others THEN
      RAISE WARNING 'app_after_message channel alerts: %', SQLERRM;
    END;
  END IF;
  RETURN NEW;
END $$;

-- Mentions and thread replies: as 20261205000000, with the TF Work name in "X mentioned you".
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
      who := CASE WHEN NEW.sender_id IS NULL THEN coalesce(NEW.author_label, 'Tech Faculty') ELSE public.app_work_name(NEW.sender_id) END;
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
