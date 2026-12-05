-- TF Work: remove doubled Slack messages in the lounges (Bill's 5 Dec audit: "Students FAQ shows twice").
-- The first Slack mirror (4 Dec) copied #talents-general and #students-general with source_ref 'slack:<channel>:<ts>'
-- and no sender ("Tech Faculty NG (Slack)"); the full Slack import later copied the same messages again as
-- '<channel>:<ts>' with the real sender, so those days show every message twice. This moves the first-mirror copy
-- of each doubled message into one archived holding chat, so nothing is deleted and it can be moved back.
DO $$
DECLARE holder uuid; n int;
BEGIN
  SELECT id INTO holder FROM public.app_conversations
    WHERE kind = 'channel' AND slug = 'slack-first-copy-doubles' LIMIT 1;
  IF holder IS NULL THEN
    INSERT INTO public.app_conversations (kind, slug, title, is_private, audience, archived_at, description)
    VALUES ('channel', 'slack-first-copy-doubles', 'Slack first-copy doubles', true, 'staff', now(),
            'Archived: messages the first Slack mirror copied twice (moved out of the lounges on 5 Dec 2026).')
    RETURNING id INTO holder;
  END IF;
  UPDATE public.app_messages s
     SET moved_from = s.conversation_id, conversation_id = holder
   WHERE s.source = 'slack' AND s.source_ref LIKE 'slack:%' AND s.conversation_id <> holder
      AND EXISTS (SELECT 1 FROM public.app_messages d
                  WHERE d.conversation_id = s.conversation_id AND d.source = 'slack'
                    AND d.source_ref = substr(s.source_ref, 7));
  GET DIAGNOSTICS n = ROW_COUNT;
  RAISE NOTICE 'moved % doubled first-mirror messages', n;
END $$;
