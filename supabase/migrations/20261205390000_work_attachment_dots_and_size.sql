-- Files sent in TF Work: let names with ".." in them through, and allow up to 50 MB.
--
-- 1. The attachment check refused any path containing "..", so a file named e.g.
--    "Assignment for the day..docx" could never be attached (the Slack copy of it kept
--    failing every 3 minutes). Only a real ".." folder step is a risk, so refuse just that.
-- 2. The chat-files bucket allowed 25 MB while the composer allows 50 MB, so files of
--    25-50 MB failed at upload. Match the composer.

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
    ELSIF coalesce(a->>'path', '') NOT LIKE NEW.conversation_id::text || '/%'
       OR (a->>'path') ~ '(^|/)\.\.(/|$)' THEN
      RAISE EXCEPTION 'Bad attachment';
    END IF;
  END LOOP;
  IF NEW.body_auto AND jsonb_array_length(NEW.attachments) = 0 THEN NEW.body_auto := false; END IF;
  RETURN NEW;
END $function$;

UPDATE storage.buckets SET file_size_limit = 52428800 WHERE id = 'chat-files';
