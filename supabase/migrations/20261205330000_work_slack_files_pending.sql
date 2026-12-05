-- Tech Faculty Work: Slack files still to copy into TF Work storage (5 Dec 2026 audit).
-- The copier asked for messages with `.contains("attachments", [{...}])`, which the Supabase client sends as
-- `cs.{[object Object]}`: Postgres refused it, so not one of the ~1,937 Slack files was copied. It also picked
-- the newest 400 file messages whether or not they were already copied, so it would never reach older files.
-- This returns only messages with a Slack file that has neither a copy (path) nor a recorded copy error.
CREATE OR REPLACE FUNCTION public.app_slack_files_pending(p_limit integer DEFAULT 40)
RETURNS TABLE (id uuid, conversation_id uuid, attachments jsonb)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT m.id, m.conversation_id, m.attachments
    FROM public.app_messages m
   WHERE m.source = 'slack' AND m.deleted_at IS NULL
     AND jsonb_typeof(m.attachments) = 'array'
     AND jsonb_path_exists(m.attachments,
           '$[*] ? (@.source == "slack" && exists(@.slack_file_id) && !exists(@.path) && !exists(@.copy_error))')
   ORDER BY m.created_at DESC
   LIMIT least(greatest(coalesce(p_limit, 40), 1), 400)
$$;
REVOKE ALL ON FUNCTION public.app_slack_files_pending(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_files_pending(integer) TO service_role;
