-- Tech Faculty Work: the Slackbot DM ("Member": "@x joined via your invite link!") leaves the DM list.
-- To the owner's Slack token, Slackbot is "USLACK", not "USLACKBOT", so 20261205290000 archived nothing
-- (checked 5 Dec 2026: conversation D0BCBUZK482, 625 messages, all from USLACK). Kept, not deleted.
UPDATE public.app_conversations c SET archived_at = now()
 WHERE c.kind = 'direct' AND c.archived_at IS NULL AND c.slack_channel_id IS NOT NULL
   AND EXISTS (SELECT 1 FROM public.app_messages m
                WHERE m.conversation_id = c.id AND m.slack_user_id IN ('USLACK', 'USLACKBOT'))
   AND NOT EXISTS (SELECT 1 FROM public.app_messages m
                    WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
                      AND coalesce(m.slack_user_id, '') NOT IN ('USLACK', 'USLACKBOT', 'U05DRHRLT42')
                      AND (m.slack_user_id IS NOT NULL OR m.sender_id IS DISTINCT FROM public.app_work_owner_id()));
