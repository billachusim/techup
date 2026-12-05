-- TF Work speed-up, step 2 of 2 (5 Dec 2026). The faster sidebar from step 1 matched the live one on live data
-- (owner 1,558 chats, a busy member and a new member: same rows, names, permissions, unread and mention counts and
-- home counts). Owner sidebar 1,157 ms -> 28 ms, owner home counts 1,869 ms -> 42 ms. This swaps the live functions to
-- the faster bodies and removes the step-1 test copies. Same columns and grants; polling and access rules unchanged.
-- The sort gains c.id as a last tie-breaker, so chats with identical sort keys keep a stable order between refreshes
-- (before, their relative order was arbitrary).

CREATE OR REPLACE FUNCTION public.app_work_sidebar()
RETURNS TABLE (id uuid, kind text, name text, is_private boolean, topic text, unread integer, mentions integer,
               last_message_at timestamptz, last_message_preview text, muted boolean, can_post boolean, desk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH u AS MATERIALIZED (
    -- caller-wide facts, worked out once instead of once per chat
    SELECT auth.uid() AS uid,
           coalesce(public.is_staff(auth.uid()), false) AS staff,
           public.app_is_banned(auth.uid()) AS banned,
           EXISTS (SELECT 1 FROM public.app_rules_accepted r WHERE r.user_id = auth.uid()) AS rules
  )
  SELECT c.id, c.kind,
    CASE WHEN c.kind = 'channel' THEN coalesce(c.slug, c.title)
         WHEN c.kind = 'support' AND c.owner_user_id = u.uid THEN coalesce(public.app_desk_label(c.desk), 'Tech Faculty support')
         WHEN c.kind = 'support' THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member')
           || ' · ' || CASE c.desk WHEN 'hr' THEN 'HR desk' WHEN 'accounts' THEN 'Accounts desk' WHEN 'gm' THEN 'GM desk'
                                   WHEN 'claire' THEN 'Claire desk' ELSE 'Support' END
         WHEN c.kind = 'submission' AND c.title IS NULL THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member') || ' · Task work'
         WHEN c.kind = 'direct' THEN coalesce(c.title,
           (SELECT nullif(p.name, '') FROM public.app_conversation_members o
              LEFT JOIN public.profiles p ON p.id = o.user_id
             WHERE o.conversation_id = c.id AND o.user_id <> u.uid LIMIT 1),
           (SELECT sp.name FROM public.app_slack_channel_members scm
              JOIN public.app_slack_people sp ON sp.slack_user_id = scm.slack_user_id
             WHERE c.slack_channel_id IS NOT NULL AND scm.slack_channel_id = c.slack_channel_id
               AND sp.user_id IS DISTINCT FROM u.uid AND sp.user_id IS DISTINCT FROM c.created_by LIMIT 1),
           'Member')
         ELSE c.title END,
    c.is_private, c.topic,
    coalesce(cnt.unread, 0)::int, coalesce(cnt.mentions, 0)::int,
    c.last_message_at, c.last_message_preview, coalesce(me.muted, false),
    -- same rule as app_can_post(c.id); the chat is already known to be unarchived and the caller's membership row is "me"
    coalesce(u.uid IS NOT NULL AND NOT u.banned AND (u.staff OR u.rules) AND c.kind <> 'app'
             AND (u.staff OR (me.user_id IS NOT NULL AND (NOT c.staff_only_posting OR me.role = 'moderator'))), false),
    c.desk
  FROM u
  CROSS JOIN public.app_conversations c
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = u.uid
  LEFT JOIN LATERAL (
    -- one pass over the chat's new messages for both numbers
    SELECT count(*) FILTER (WHERE m.thread_root IS NULL AND m.hidden_at IS NULL) AS unread,
           count(*) FILTER (WHERE u.uid = ANY (m.mentions) OR m.mention_all) AS mentions
      FROM public.app_messages m
     WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
       AND m.sender_id IS DISTINCT FROM u.uid AND m.created_at > coalesce(me.last_read_at, '-infinity')
  ) cnt ON true
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (u.staff AND c.kind = 'support'))
  ORDER BY c.kind = 'channel' DESC, lower(coalesce(c.slug, c.title, '')), c.last_message_at DESC NULLS LAST, c.id
$$;

CREATE OR REPLACE FUNCTION public.app_work_home_counts()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS MATERIALIZED (SELECT x.unread, x.muted FROM public.app_work_sidebar() x)
  SELECT jsonb_build_object(
    'catch_up', (SELECT count(*) FROM s WHERE s.unread > 0 AND NOT s.muted),
    'catch_up_messages', (SELECT coalesce(sum(s.unread), 0) FROM s WHERE NOT s.muted),
    'threads', (SELECT count(*) FROM public.app_my_threads() t WHERE t.unread),
    'todos', (SELECT count(*) FROM public.app_saved_messages sm WHERE sm.user_id = auth.uid()),
    'activity', (SELECT count(*) FROM public.app_notifications n WHERE n.user_id = auth.uid() AND n.read_at IS NULL),
    'huddles', 0)
$$;

DROP FUNCTION IF EXISTS public.app_work_sidebar_check(uuid);
DROP FUNCTION IF EXISTS public.app_work_home_counts_v2();
DROP FUNCTION IF EXISTS public.app_work_sidebar_v2();
