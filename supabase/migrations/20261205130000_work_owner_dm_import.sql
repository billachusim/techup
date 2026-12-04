-- Tech Faculty Work: import the Tech Faculty NG account's own Slack DMs (the website's Slack connection is
-- the bot and can't read them). An admin's signed-in session sends one DM at a time with its messages,
-- in the same row shape as channels. Admins only.
CREATE OR REPLACE FUNCTION public.app_work_import_slack_dm(p_dm jsonb, p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; res jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  cid := public.app_slack_import_dm(p_dm);
  res := public.app_slack_import_messages(cid, coalesce(p_rows, '[]'::jsonb));
  RETURN res || jsonb_build_object('conversation_id', cid);
END $$;
REVOKE ALL ON FUNCTION public.app_work_import_slack_dm(jsonb, jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_import_slack_dm(jsonb, jsonb) TO authenticated;

-- DMs adopted from the bot's DM list go back to being plain Work DMs.
UPDATE public.app_conversations c SET slack_channel_id = NULL
 WHERE c.kind = 'direct' AND c.slack_channel_id IN (SELECT channel_id FROM public.app_slack_mirror WHERE kind = 'im')
   AND EXISTS (SELECT 1 FROM public.app_messages m WHERE m.conversation_id = c.id);

-- Remove the empty DMs made from the bot's DM list (#325 before #328); they hold no messages.
DELETE FROM public.app_conversations c
 WHERE c.kind = 'direct' AND c.slack_channel_id LIKE 'D%'
   AND NOT EXISTS (SELECT 1 FROM public.app_messages m WHERE m.conversation_id = c.id);
DELETE FROM public.app_slack_channel_members scm
 WHERE scm.slack_channel_id LIKE 'D%'
   AND NOT EXISTS (SELECT 1 FROM public.app_conversations c WHERE c.slack_channel_id = scm.slack_channel_id);
