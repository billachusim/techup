-- Bill, 27 Nov 2026: the morning digest is now the ONE daily email to Bill (held staff
-- notifications + applications + what is waiting), so it runs every day at 06:00 UTC
-- (07:00 Lagos), not only on Mondays. Only the schedule changes; the job's command
-- (URL and x-cron-secret header) stays as it is.
SELECT cron.alter_job(
  (SELECT jobid FROM cron.job WHERE jobname = 'admin-morning-digest'),
  schedule := '0 6 * * *'
)
WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'admin-morning-digest');
