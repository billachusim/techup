-- TF Work: Slack messages with files were being skipped. The attachment check only accepted files stored in
-- TF Work (path '<chat id>/...'), but copied Slack files are a Slack link (the file stays on Slack).
-- Accept those, then copy again every Slack chat that had already finished, so the missing messages come over.
CREATE OR REPLACE FUNCTION public.app_check_attachments()
RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE a jsonb;
BEGIN
  FOR a IN SELECT * FROM jsonb_array_elements(NEW.attachments) LOOP
    IF coalesce(a->>'kind', '') NOT IN ('image','video','audio','file') THEN
      RAISE EXCEPTION 'Bad attachment';
    END IF;
    IF a->>'source' = 'slack' AND coalesce(a->>'path', '') = '' THEN
      -- A Slack file: only a Slack link (or none) is allowed.
      IF a->>'url' IS NOT NULL AND (a->>'url') !~ '^https://[a-z0-9-]+\.slack\.com/' THEN
        RAISE EXCEPTION 'Bad attachment';
      END IF;
    ELSIF coalesce(a->>'path', '') NOT LIKE NEW.conversation_id::text || '/%' OR (a->>'path') LIKE '%..%' THEN
      RAISE EXCEPTION 'Bad attachment';
    END IF;
  END LOOP;
  IF NEW.body_auto AND jsonb_array_length(NEW.attachments) = 0 THEN NEW.body_auto := false; END IF;
  RETURN NEW;
END $function$;

-- Copy finished Slack chats again from the start (already-copied messages are skipped, so nothing doubles).
UPDATE public.app_slack_mirror
   SET backfill_done = false, backfill_cursor = NULL, threads_pending = '{}', note = NULL
 WHERE backfill_done;
