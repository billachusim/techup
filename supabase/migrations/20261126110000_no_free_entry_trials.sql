-- Bill, 26 Nov 2026: role listings are entry doors only. No free entry / work
-- trial before selection: talent get real paid tasks from the Priority list by
-- Slack DM the same day. Turn the work trial off on every role (the column and
-- the HR option stay, so a trial can still be set deliberately on one role).
UPDATE public.talent_roles SET work_trial_works = 0 WHERE work_trial_works > 0;
