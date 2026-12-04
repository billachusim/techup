-- Tech Faculty Work: Slack-style Home, Catch Up, channel and member views (Bill, 4 Dec 2026).
-- Read helpers for the web app at work.techfaculty.ng. They show Slack people who have no account yet
-- by their Slack name and photo (app_slack_people). Needs 20261205000000_work_slack_import.sql first.

-- Who wrote a message: name, photo and Slack id, for app members and Slack-only people alike.
CREATE OR REPLACE FUNCTION public.app_work_author(p_sender uuid, p_slack text, p_label text, p_desk text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'user_id', p_sender,
    'slack_user_id', coalesce(p_slack, sp.slack_user_id),
    'name', coalesce(nullif(p.name, ''), sp.name, p_label,
                     CASE WHEN p_sender IS NULL THEN coalesce(public.app_desk_label(p_desk), 'Tech Faculty') END, 'Member'),
    'avatar', coalesce(sp.avatar_url, sp2.avatar_url),
    'is_staff', p_sender IS NULL OR public.is_staff(p_sender))
  FROM (SELECT 1) one
  LEFT JOIN public.profiles p ON p.id = p_sender
  LEFT JOIN public.app_slack_people sp ON sp.slack_user_id = p_slack
  LEFT JOIN LATERAL (SELECT avatar_url FROM public.app_slack_people WHERE user_id = p_sender AND p_sender IS NOT NULL LIMIT 1) sp2 ON true
$$;

-- Sidebar: every chat I'm in, Slack-style. Channels are named by their slug (#tf-deal-finders).
CREATE OR REPLACE FUNCTION public.app_work_sidebar()
RETURNS TABLE (id uuid, kind text, name text, is_private boolean, topic text, unread integer, mentions integer,
               last_message_at timestamptz, last_message_preview text, muted boolean, can_post boolean, desk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind,
    CASE WHEN c.kind = 'channel' THEN coalesce(c.slug, c.title)
         WHEN c.kind = 'support' AND c.owner_user_id = auth.uid() THEN coalesce(public.app_desk_label(c.desk), 'Tech Faculty support')
         WHEN c.kind = 'support' THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member')
         WHEN c.kind = 'direct' THEN coalesce(c.title, (
           SELECT coalesce(nullif(p.name, ''), 'Member') FROM public.app_conversation_members o
             LEFT JOIN public.profiles p ON p.id = o.user_id
            WHERE o.conversation_id = c.id AND o.user_id <> auth.uid() LIMIT 1))
         ELSE c.title END,
    c.is_private, c.topic,
    (SELECT count(*)::int FROM public.app_messages m
      WHERE m.conversation_id = c.id AND m.deleted_at IS NULL AND m.hidden_at IS NULL AND m.thread_root IS NULL
        AND m.sender_id IS DISTINCT FROM auth.uid() AND m.created_at > coalesce(me.last_read_at, '-infinity')),
    (SELECT count(*)::int FROM public.app_messages m
      WHERE m.conversation_id = c.id AND m.deleted_at IS NULL AND (auth.uid() = ANY (m.mentions) OR m.mention_all)
        AND m.sender_id IS DISTINCT FROM auth.uid() AND m.created_at > coalesce(me.last_read_at, '-infinity')),
    c.last_message_at, c.last_message_preview, coalesce(me.muted, false), public.app_can_post(c.id), c.desk
  FROM public.app_conversations c
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (public.is_staff(auth.uid()) AND c.kind = 'support'))
  ORDER BY c.kind = 'channel' DESC, lower(coalesce(c.slug, c.title, '')), c.last_message_at DESC NULLS LAST
$$;

-- Home cards: Catch Up (chats with unread), Threads (unread threads), To-dos (saved items), Activity.
CREATE OR REPLACE FUNCTION public.app_work_home_counts()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'catch_up', (SELECT count(*) FROM public.app_work_sidebar() s WHERE s.unread > 0 AND NOT s.muted),
    'catch_up_messages', (SELECT coalesce(sum(s.unread), 0) FROM public.app_work_sidebar() s WHERE NOT s.muted),
    'threads', (SELECT count(*) FROM public.app_my_threads() t WHERE t.unread),
    'todos', (SELECT count(*) FROM public.app_saved_messages s WHERE s.user_id = auth.uid()),
    'activity', (SELECT count(*) FROM public.app_notifications n WHERE n.user_id = auth.uid() AND n.read_at IS NULL),
    'huddles', 0)
$$;

-- Catch Up: one card per chat with unread messages, oldest unread first, with up to 30 new messages each.
CREATE OR REPLACE FUNCTION public.app_work_catch_up(p_limit integer DEFAULT 50)
RETURNS TABLE (conversation_id uuid, kind text, name text, is_private boolean, unread integer, last_read_at timestamptz, messages jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.id, s.kind, s.name, s.is_private, s.unread, me.last_read_at,
    coalesce((SELECT jsonb_agg(x ORDER BY x->>'created_at') FROM (
      SELECT jsonb_build_object('id', m.id, 'body', m.body, 'created_at', m.created_at, 'attachments', m.attachments,
               'reply_count', m.reply_count, 'author', public.app_work_author(m.sender_id, m.slack_user_id, m.author_label, s.desk)) AS x
        FROM public.app_messages m
       WHERE m.conversation_id = s.id AND m.deleted_at IS NULL AND m.hidden_at IS NULL AND m.thread_root IS NULL
         AND m.created_at > coalesce(me.last_read_at, '-infinity')
       ORDER BY m.created_at DESC LIMIT 30) q), '[]'::jsonb)
  FROM public.app_work_sidebar() s
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = s.id AND me.user_id = auth.uid()
  WHERE s.unread > 0 AND NOT s.muted
  ORDER BY s.last_message_at ASC
  LIMIT least(greatest(coalesce(p_limit, 50), 1), 200)
$$;

-- Mark a chat read (Catch Up "Mark as Read", opening a chat), or unread from a message on.
CREATE OR REPLACE FUNCTION public.app_work_set_read(p_conv uuid, p_read boolean DEFAULT true, p_from_message uuid DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t timestamptz;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_read THEN
    t := now();
  ELSE
    SELECT created_at - interval '1 millisecond' INTO t FROM public.app_messages
     WHERE conversation_id = p_conv AND (id = p_from_message OR p_from_message IS NULL)
     ORDER BY created_at DESC LIMIT 1;
    IF t IS NULL THEN RETURN; END IF;
  END IF;
  UPDATE public.app_conversation_members SET last_read_at = t WHERE conversation_id = p_conv AND user_id = auth.uid();
END $$;

-- Messages of a chat or a thread, newest first (chat) or in order (thread), with authors and reactions.
CREATE OR REPLACE FUNCTION public.app_work_messages(p_conv uuid, p_thread uuid DEFAULT NULL, p_before timestamptz DEFAULT NULL, p_limit integer DEFAULT 50)
RETURNS TABLE (id uuid, author jsonb, body text, created_at timestamptz, edited_at timestamptz, deleted boolean, source text,
               attachments jsonb, pinned boolean, reactions jsonb, slack_reactions jsonb, thread_root uuid, reply_count integer,
               last_reply_at timestamptz, reply_people jsonb, also_in_channel boolean, mentions uuid[], saved boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE staff boolean := public.is_staff(auth.uid()); d text;
BEGIN
  IF NOT (staff OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT desk INTO d FROM public.app_conversations c WHERE c.id = p_conv;
  RETURN QUERY
  SELECT m.id, public.app_work_author(m.sender_id, m.slack_user_id, m.author_label, d),
         CASE WHEN m.deleted_at IS NOT NULL THEN '' WHEN m.hidden_at IS NOT NULL AND NOT staff AND m.sender_id IS DISTINCT FROM auth.uid() THEN '' ELSE m.body END,
         m.created_at, m.edited_at, m.deleted_at IS NOT NULL, m.source,
         CASE WHEN m.deleted_at IS NOT NULL THEN '[]'::jsonb ELSE m.attachments END,
         m.pinned_at IS NOT NULL,
         coalesce((SELECT jsonb_agg(jsonb_build_object('emoji', r.emoji, 'count', r.n, 'mine', r.mine) ORDER BY r.first)
                     FROM (SELECT x.emoji, count(*)::int AS n, bool_or(x.user_id = auth.uid()) AS mine, min(x.created_at) AS first
                             FROM public.app_message_reactions x WHERE x.message_id = m.id GROUP BY x.emoji) r), '[]'::jsonb),
         m.slack_reactions, m.thread_root, m.reply_count, m.last_reply_at,
         CASE WHEN m.reply_count > 0 THEN (
           SELECT coalesce(jsonb_agg(a), '[]'::jsonb) FROM (
             SELECT DISTINCT ON (coalesce(rr.sender_id::text, rr.slack_user_id, rr.author_label))
                    public.app_work_author(rr.sender_id, rr.slack_user_id, rr.author_label, d) AS a
               FROM public.app_messages rr WHERE rr.thread_root = m.id
              ORDER BY coalesce(rr.sender_id::text, rr.slack_user_id, rr.author_label) LIMIT 5) z)
         END,
         m.also_in_channel, m.mentions,
         EXISTS (SELECT 1 FROM public.app_saved_messages s WHERE s.user_id = auth.uid() AND s.message_id = m.id)
    FROM public.app_messages m
   WHERE m.conversation_id = p_conv
     AND (CASE WHEN p_thread IS NULL THEN (m.thread_root IS NULL OR m.also_in_channel)
               ELSE (m.id = p_thread OR m.thread_root = p_thread) END)
     AND (p_before IS NULL OR m.created_at < p_before)
     AND (staff OR m.hidden_at IS NULL OR m.sender_id = auth.uid())
     AND NOT EXISTS (SELECT 1 FROM public.app_user_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
   ORDER BY CASE WHEN p_thread IS NULL THEN m.created_at END DESC, m.created_at ASC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$;

-- Channel details: name, topic, purpose and members (app members plus Slack people without an account).
CREATE OR REPLACE FUNCTION public.app_work_channel(p_conv uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.app_conversations%ROWTYPE; out jsonb;
BEGIN
  SELECT * INTO c FROM public.app_conversations WHERE id = p_conv;
  IF c.id IS NULL OR NOT (public.is_staff(auth.uid()) OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT jsonb_build_object(
    'id', c.id, 'name', coalesce(c.slug, c.title), 'title', c.title, 'topic', c.topic, 'description', c.description,
    'is_private', c.is_private, 'created_at', c.created_at,
    'member_count', (SELECT count(*) FROM (
        SELECT m.user_id::text FROM public.app_conversation_members m WHERE m.conversation_id = c.id
        UNION SELECT s.slack_user_id FROM public.app_slack_channel_members s
                JOIN public.app_slack_people sp ON sp.slack_user_id = s.slack_user_id
               WHERE s.slack_channel_id = c.slack_channel_id AND sp.user_id IS NULL AND NOT sp.is_bot) u),
    'pinned', (SELECT count(*) FROM public.app_messages pm WHERE pm.conversation_id = c.id AND pm.pinned_at IS NOT NULL))
  INTO out;
  RETURN out;
END $$;

CREATE OR REPLACE FUNCTION public.app_work_channel_members(p_conv uuid, p_search text DEFAULT NULL, p_limit integer DEFAULT 100, p_offset integer DEFAULT 0)
RETURNS TABLE (user_id uuid, slack_user_id text, name text, title text, avatar text, role text, has_account boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE sc text;
BEGIN
  IF NOT (public.is_staff(auth.uid()) OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT slack_channel_id INTO sc FROM public.app_conversations WHERE id = p_conv;
  RETURN QUERY
  SELECT * FROM (
    SELECT m.user_id, sp.slack_user_id, coalesce(nullif(p.name, ''), sp.name, 'Member'), sp.title, sp.avatar_url, m.role, true
      FROM public.app_conversation_members m
      LEFT JOIN public.profiles p ON p.id = m.user_id
      LEFT JOIN LATERAL (SELECT * FROM public.app_slack_people x WHERE x.user_id = m.user_id LIMIT 1) sp ON true
     WHERE m.conversation_id = p_conv
    UNION ALL
    SELECT NULL::uuid, sp.slack_user_id, sp.name, sp.title, sp.avatar_url, 'member', false
      FROM public.app_slack_channel_members s JOIN public.app_slack_people sp ON sp.slack_user_id = s.slack_user_id
     WHERE sc IS NOT NULL AND s.slack_channel_id = sc AND sp.user_id IS NULL AND NOT sp.is_bot AND NOT sp.deleted
  ) all_members(user_id, slack_user_id, name, title, avatar, role, has_account)
  WHERE p_search IS NULL OR all_members.name ILIKE '%' || p_search || '%'
  ORDER BY all_members.name
  LIMIT least(greatest(coalesce(p_limit, 100), 1), 500) OFFSET greatest(coalesce(p_offset, 0), 0);
END $$;

-- Search messages in my chats (Search tab).
CREATE OR REPLACE FUNCTION public.app_work_search(p_query text, p_limit integer DEFAULT 50)
RETURNS TABLE (message_id uuid, conversation_id uuid, chat_name text, thread_root uuid, author jsonb, body text, created_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.conversation_id, s.name, m.thread_root, public.app_work_author(m.sender_id, m.slack_user_id, m.author_label, s.desk),
         left(m.body, 400), m.created_at
    FROM public.app_work_sidebar() s
    JOIN public.app_messages m ON m.conversation_id = s.id
   WHERE char_length(trim(coalesce(p_query, ''))) >= 2
     AND m.deleted_at IS NULL AND m.hidden_at IS NULL AND m.body ILIKE '%' || trim(p_query) || '%'
   ORDER BY m.created_at DESC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200)
$$;

REVOKE ALL ON FUNCTION public.app_work_author(uuid, text, text, text), public.app_work_sidebar(), public.app_work_home_counts(),
  public.app_work_catch_up(integer), public.app_work_set_read(uuid, boolean, uuid),
  public.app_work_messages(uuid, uuid, timestamptz, integer), public.app_work_channel(uuid),
  public.app_work_channel_members(uuid, text, integer, integer), public.app_work_search(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_sidebar(), public.app_work_home_counts(),
  public.app_work_catch_up(integer), public.app_work_set_read(uuid, boolean, uuid),
  public.app_work_messages(uuid, uuid, timestamptz, integer), public.app_work_channel(uuid),
  public.app_work_channel_members(uuid, text, integer, integer), public.app_work_search(text, integer) TO authenticated;
