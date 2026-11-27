-- Bill, 27 Nov 2026: the one big 07:00 talent Slack sync failed 4 days in 7 (host limits) and left
-- 408 talent waiting. Run small batches every 2 hours instead: 05:17-21:17 UTC = 06:17-22:17 Lagos,
-- off the hour so it does not start alongside other jobs. Only the schedule changes.
SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'talent-slack-sync'),
  schedule := '17 5-21/2 * * *'
)
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'talent-slack-sync');
