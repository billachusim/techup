-- Tech Faculty Work: the last chat that showed as "Member" in the DM list leaves it (5 Dec 2026 audit).
-- Checked 5 Dec: Slack DM D05HN3A62KF, 2 messages from 27 Mar 2024 (Slackbot and a Slack account that no longer
-- has a name), so TF Work can't show a real name for it. Archived, not deleted; nothing else is touched.
UPDATE public.app_conversations
   SET archived_at = now()
 WHERE kind = 'direct' AND archived_at IS NULL AND slack_channel_id = 'D05HN3A62KF';
