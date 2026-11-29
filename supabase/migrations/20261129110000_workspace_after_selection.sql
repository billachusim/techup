-- Security (29 Nov 2026, Lovable finding "Any signed-in user can accept their own role match"):
-- a talent could accept their own match and then read the project workspace (brief, Drive,
-- task board, Slack channel). The workspace now opens only once staff have moved the match on
-- (work trial, assessment, interview, hired, onboarded). Approved/accepted talent still see
-- the role and its WhatsApp group link (get_project_group_url, unchanged).
CREATE OR REPLACE FUNCTION public.get_project_workspace(_role_id uuid)
 RETURNS TABLE(role_id uuid, whatsapp_group_url text, slack_channel_url text, task_board_url text, drive_url text, project_brief text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT r.id, r.whatsapp_group_url, r.slack_channel_url, r.task_board_url, r.drive_url, r.project_brief
  FROM public.talent_roles r
  WHERE r.id = _role_id
    AND (
      public.is_staff(auth.uid())
      OR EXISTS (
        SELECT 1
        FROM public.role_matches m
        JOIN public.talent_profiles p ON p.id = m.talent_profile_id
        WHERE m.role_id = r.id
          AND p.user_id = auth.uid()
          AND m.status IN ('trial','assessment','interview','hired','onboarded')
      )
    )
  LIMIT 1;
$function$;
