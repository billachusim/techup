-- TF Work audit fixes (Bill, 4 Dec 2026).
-- 1. Sidebar: a staff member's view of someone's desk chats (HR, Accounts, support, task work) is named
--    "Name · HR desk" etc., so one person no longer shows up several times as if they were separate DMs.
--    The app lists these under "Support desks", apart from real DMs.
-- 2. People search (search bar, New message): finds everyone in Slack too, including people who have not
--    signed in to TF Work yet (e.g. found by their Slack name or email), and opens the existing DM.

CREATE OR REPLACE FUNCTION public.app_work_sidebar()
RETURNS TABLE (id uuid, kind text, name text, is_private boolean, topic text, unread integer, mentions integer,
               last_message_at timestamptz, last_message_preview text, muted boolean, can_post boolean, desk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind,
    CASE WHEN c.kind = 'channel' THEN coalesce(c.slug, c.title)
         WHEN c.kind = 'support' AND c.owner_user_id = auth.uid() THEN coalesce(public.app_desk_label(c.desk), 'Tech Faculty support')
         WHEN c.kind = 'support' THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member')
           || ' · ' || CASE c.desk WHEN 'hr' THEN 'HR desk' WHEN 'accounts' THEN 'Accounts desk' WHEN 'gm' THEN 'GM desk'
                                   WHEN 'claire' THEN 'Claire desk' ELSE 'Support' END
         WHEN c.kind = 'submission' AND c.title IS NULL THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member') || ' · Task work'
         WHEN c.kind = 'direct' THEN coalesce(c.title,
           (SELECT nullif(p.name, '') FROM public.app_conversation_members o
              LEFT JOIN public.profiles p ON p.id = o.user_id
             WHERE o.conversation_id = c.id AND o.user_id <> auth.uid() LIMIT 1),
           (SELECT sp.name FROM public.app_slack_channel_members scm
              JOIN public.app_slack_people sp ON sp.slack_user_id = scm.slack_user_id
             WHERE c.slack_channel_id IS NOT NULL AND scm.slack_channel_id = c.slack_channel_id
               AND sp.user_id IS DISTINCT FROM auth.uid() AND sp.user_id IS DISTINCT FROM c.created_by LIMIT 1),
           'Member')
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

-- People by name, Slack name or email: TF Work accounts plus Slack members who have not joined yet.
-- dm_id is the viewer's existing one-to-one chat with that person (Slack DMs included), if any.
CREATE OR REPLACE FUNCTION public.app_work_people(p_query text, p_limit integer DEFAULT 20)
RETURNS TABLE (user_id uuid, slack_user_id text, name text, email text, avatar text, joined boolean, dm_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH q AS (SELECT trim(coalesce(p_query, '')) AS t),
  hits AS (
    SELECT p.id AS uid, sp.slack_user_id AS sid,
           coalesce(nullif(p.name, ''), sp.name, split_part(p.email, '@', 1)) AS nm,
           p.email AS em, sp.avatar_url AS av, true AS joined
      FROM public.profiles p
      LEFT JOIN LATERAL (SELECT s.slack_user_id, s.name, s.avatar_url FROM public.app_slack_people s
                          WHERE s.user_id = p.id ORDER BY s.deleted, s.slack_user_id LIMIT 1) sp ON true, q
     WHERE char_length(q.t) >= 2
       AND (p.name ILIKE '%' || q.t || '%'
            OR (public.is_staff(auth.uid()) AND p.email ILIKE '%' || q.t || '%')
            OR EXISTS (SELECT 1 FROM public.app_slack_people s2 WHERE s2.user_id = p.id
                        AND (s2.name ILIKE '%' || q.t || '%' OR s2.real_name ILIKE '%' || q.t || '%')))
    UNION ALL
    SELECT NULL, s.slack_user_id, coalesce(nullif(s.real_name, ''), s.name), s.email, s.avatar_url, false
      FROM public.app_slack_people s, q
     WHERE char_length(q.t) >= 2 AND s.user_id IS NULL AND NOT s.is_bot AND NOT s.deleted
       AND (s.name ILIKE '%' || q.t || '%' OR s.real_name ILIKE '%' || q.t || '%'
            OR (public.is_staff(auth.uid()) AND s.email ILIKE '%' || q.t || '%'))
  )
  SELECT h.uid, h.sid, h.nm,
         CASE WHEN public.is_staff(auth.uid()) THEN h.em END,
         h.av, h.joined,
         coalesce(
           (SELECT c.id FROM public.app_conversations c
             WHERE h.uid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL
               AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
               AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = h.uid)
             ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1),
           (SELECT c.id FROM public.app_conversations c
              JOIN public.app_slack_channel_members scm ON scm.slack_channel_id = c.slack_channel_id
             WHERE h.sid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL AND scm.slack_user_id = h.sid
               AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
             ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1))
    FROM hits h
   WHERE auth.uid() IS NOT NULL
   ORDER BY h.joined DESC, lower(h.nm)
   LIMIT least(greatest(coalesce(p_limit, 20), 1), 50)
$$;
REVOKE ALL ON FUNCTION public.app_work_people(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_people(text, integer) TO authenticated;
