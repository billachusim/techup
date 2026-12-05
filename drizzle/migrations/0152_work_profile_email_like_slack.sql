-- TF Work profile cards work like Slack's (Bill, 5 Dec 2026: "You show their Slack name exactly as it shows on Slack,
-- and then when people open their profile, they can see their real name or email ... just like Slack works").
-- The name in chats stays the Slack display name. The profile card already shows the full name (Slack's full name
-- field) to everyone; now it also shows the email Slack shows on that person's Slack profile to every signed-in
-- member, as Slack does. People who never used Slack keep their website email visible to staff only.
CREATE OR REPLACE FUNCTION public.app_work_person(p_user uuid DEFAULT NULL, p_slack text DEFAULT NULL)
RETURNS TABLE (user_id uuid, slack_user_id text, name text, full_name text, title text, avatar text, email text,
               is_staff boolean, on_work boolean, dm_id uuid, name_set boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH sp AS (
    SELECT s.* FROM public.app_slack_people s
     WHERE (p_slack IS NOT NULL AND s.slack_user_id = p_slack)
        OR (p_slack IS NULL AND p_user IS NOT NULL AND s.user_id = p_user)
     ORDER BY s.deleted, s.updated_at DESC LIMIT 1),
  who AS (SELECT coalesce(p_user, (SELECT sp.user_id FROM sp)) AS uid)
  SELECT w.uid, (SELECT sp.slack_user_id FROM sp),
         CASE WHEN w.uid IS NOT NULL THEN public.app_work_name(w.uid) ELSE (SELECT sp.name FROM sp) END,
         coalesce((SELECT nullif(sp.real_name, '') FROM sp), (SELECT nullif(trim(p.name), '') FROM public.profiles p WHERE p.id = w.uid)),
         (SELECT nullif(sp.title, '') FROM sp),
         (SELECT sp.avatar_url FROM sp),
         CASE WHEN public.is_staff(auth.uid())
              THEN coalesce((SELECT p.email FROM public.profiles p WHERE p.id = w.uid), (SELECT sp.email FROM sp))
              ELSE (SELECT nullif(sp.email, '') FROM sp) END,
         w.uid IS NOT NULL AND coalesce(public.is_staff(w.uid), false),
         w.uid IS NOT NULL,
         (SELECT c.id FROM public.app_conversations c
           WHERE w.uid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL AND c.archived_at IS NULL
             AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
             AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = w.uid)
            ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1),
         EXISTS (SELECT 1 FROM public.app_work_names n WHERE n.user_id = w.uid)
    FROM who w
   WHERE auth.uid() IS NOT NULL AND (w.uid IS NOT NULL OR EXISTS (SELECT 1 FROM sp))
$$;

REVOKE ALL ON FUNCTION public.app_work_person(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_person(uuid, text) TO authenticated;