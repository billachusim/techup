-- TF Work, closer to Slack (Bill, 5 Dec 2026).
-- 1. Names: DMs, desk chats and message authors show the person's Slack display name (e.g. "sommy"), as Slack does,
--    falling back to the website profile name for people who were never on Slack.
-- 2. Desk chats (HR, Accounts, Claire, GM, Support) seen by staff who are not in them: only the person's messages after
--    the desk's last reply count as unread, like Slack where desk replies came from the shared account and marked it read.
--    Before, every desk chat a talent had ever written in counted, so Catch Up showed 633 for the owner.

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
         WHEN c.kind = 'support' THEN coalesce((SELECT sp.name FROM public.app_slack_people sp WHERE sp.user_id = c.owner_user_id AND NOT sp.deleted ORDER BY sp.updated_at DESC LIMIT 1), nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member')
           || ' · ' || CASE c.desk WHEN 'hr' THEN 'HR desk' WHEN 'accounts' THEN 'Accounts desk' WHEN 'gm' THEN 'GM desk'
                                   WHEN 'claire' THEN 'Claire desk' ELSE 'Support' END
         WHEN c.kind = 'submission' AND c.title IS NULL THEN coalesce((SELECT sp.name FROM public.app_slack_people sp WHERE sp.user_id = c.owner_user_id AND NOT sp.deleted ORDER BY sp.updated_at DESC LIMIT 1), nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member') || ' · Task work'
         WHEN c.kind = 'direct' THEN coalesce(c.title,
           -- the other person's Slack display name, exactly as Slack shows it
           (SELECT sp.name FROM public.app_conversation_members o
              JOIN public.app_slack_people sp ON sp.user_id = o.user_id AND NOT sp.deleted
              WHERE o.conversation_id = c.id AND o.user_id <> u.uid ORDER BY sp.updated_at DESC LIMIT 1),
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
    -- A staff member looking at someone's desk chat they are not part of: like Slack, where the desk replied from
    -- the shared account and that marked the chat read, only the person's messages after the last reply count.
    SELECT max(x.created_at) AS replied_at FROM public.app_messages x
     WHERE me.user_id IS NULL AND c.kind = 'support' AND x.conversation_id = c.id AND x.deleted_at IS NULL
       AND x.thread_root IS NULL AND x.sender_id IS DISTINCT FROM c.owner_user_id
  ) dr ON true
  LEFT JOIN LATERAL (
    -- one pass over the chat's new messages for both numbers
    SELECT count(*) FILTER (WHERE m.thread_root IS NULL AND m.hidden_at IS NULL) AS unread,
           count(*) FILTER (WHERE u.uid = ANY (m.mentions) OR m.mention_all) AS mentions
      FROM public.app_messages m
     WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
       AND m.sender_id IS DISTINCT FROM u.uid
       AND m.created_at > coalesce(me.last_read_at, '-infinity')
       AND (me.user_id IS NOT NULL OR (m.sender_id = c.owner_user_id AND m.created_at > coalesce(dr.replied_at, '-infinity')))
  ) cnt ON true
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (u.staff AND c.kind = 'support'))
  ORDER BY c.kind = 'channel' DESC, lower(coalesce(c.slug, c.title, '')), c.last_message_at DESC NULLS LAST, c.id
$$;

-- Message author names: a Slack member's Slack display name first, so names read exactly as on Slack.
CREATE OR REPLACE FUNCTION public.app_work_author(p_sender uuid, p_slack text, p_label text, p_desk text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'user_id', p_sender,
    'slack_user_id', coalesce(p_slack, sp.slack_user_id, sp2.slack_user_id),
    'name', coalesce(sp.name, sp2.name, nullif(p.name, ''), p_label,
                     CASE WHEN p_sender IS NULL THEN coalesce(public.app_desk_label(p_desk), 'Tech Faculty') END, 'Member'),
    'avatar', coalesce(sp.avatar_url, sp2.avatar_url),
    'is_staff', p_sender IS NULL OR public.is_staff(p_sender))
  FROM (SELECT 1) one
  LEFT JOIN public.profiles p ON p.id = p_sender
  LEFT JOIN public.app_slack_people sp ON sp.slack_user_id = p_slack
  LEFT JOIN LATERAL (SELECT slack_user_id, name, avatar_url FROM public.app_slack_people
                      WHERE user_id = p_sender AND p_sender IS NOT NULL AND NOT deleted ORDER BY updated_at DESC LIMIT 1) sp2 ON true
$$;
