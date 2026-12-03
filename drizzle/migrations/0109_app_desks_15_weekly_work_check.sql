CREATE OR REPLACE FUNCTION public.app_weekly_work_check()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid; n integer := 0; wk text := to_char(now() AT TIME ZONE 'Africa/Lagos', 'IYYY-IW');
BEGIN
  FOR u IN
    SELECT DISTINCT tp.user_id FROM public.talent_profiles tp
     WHERE tp.user_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.user_id = tp.user_id)
       AND NOT public.is_staff(tp.user_id)
  LOOP
    IF public.app_post_system(public.app_ensure_desk(u, 'hr'),
         'Weekly check-in: what did you work on this week, and which tools or apps did you use? A few lines is enough. It helps us match you to the right paid tasks.',
         'weekly:' || wk, 'system', 'Tech Faculty HR') IS NOT NULL THEN
      n := n + 1;
    END IF;
  END LOOP;
  RETURN n;
END $$;

SELECT cron.unschedule('app-weekly-work-check') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'app-weekly-work-check');
SELECT cron.schedule('app-weekly-work-check', '0 9 * * 1', $$ SELECT public.app_weekly_work_check(); $$);