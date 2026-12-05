-- One record for every piece of talent work (Bill, 5 Dec 2026).
-- Two ways in: the website Tasks page (main) and TF Work (desks "log as submission").
-- The website database issues every SUB number, so two desks can never use the same one and
-- submissions keep flowing even when Claude is down. The Finance Master script copies each
-- SUB into the Submissions and Evidence items tabs and sends the desks' decisions back, so the
-- talent's task status moves (claimed -> in review -> needs changes / approved -> paid)
-- whichever way the work came in.

-- SUB numbers. The sheet's hand-written numbers ran to SUB-00334 on 5 Dec; start clear of them.
-- talent_submission_bump() moves the counter past any higher number the sheet reports.
CREATE SEQUENCE IF NOT EXISTS public.talent_submission_no START 400;

CREATE TABLE IF NOT EXISTS public.talent_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sub_no integer NOT NULL UNIQUE DEFAULT nextval('public.talent_submission_no'),
  sub_id text GENERATED ALWAYS AS ('SUB-' || lpad(sub_no::text, 5, '0')) STORED,
  claim_id uuid REFERENCES public.task_claims(id) ON DELETE SET NULL,
  talent_profile_id uuid REFERENCES public.talent_profiles(id) ON DELETE SET NULL,
  task_id text NOT NULL,
  task_title text NOT NULL,
  is_entry boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'website' CHECK (source IN ('website','tf_work','app')),
  links text[] NOT NULL DEFAULT '{}',
  note text,
  -- [{bucket, path, name, mime, sha256}] (website photos in task-proofs, TF Work files in chat-files,
  -- or {url} for a Slack-copied file)
  files jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'in_review'
    CHECK (status IN ('in_review','needs_changes','approved','rejected','paid')),
  versions integer NOT NULL DEFAULT 1,          -- 1 + resubmissions after "needs changes"
  client text,                                   -- client the work is for, or a potential client
  dup_same_talent text[] NOT NULL DEFAULT '{}',  -- SUB ids of this talent's other work with the same items
  dup_other_talent text[] NOT NULL DEFAULT '{}', -- SUB ids of OTHER talents' work with the same items
  ai_status text NOT NULL DEFAULT 'none'
    CHECK (ai_status IN ('none','skipped','pending','done','needs_staff','failed')),
  ai_note text,
  spot_check boolean NOT NULL DEFAULT false,     -- every 5th AI pass: HR re-opens it
  ai_approved_at timestamptz,                    -- set when the website AI approved it (spot-check count)
  logged_by text,                                -- desk that logged a TF Work submission
  work_message_ids uuid[] NOT NULL DEFAULT '{}',
  sheet_state jsonb,                             -- last decision cells read from the sheet
  sheet_synced_at timestamptz,                   -- null = the sheet still needs this version
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS talent_submissions_sub_id_idx ON public.talent_submissions (sub_id);
CREATE INDEX IF NOT EXISTS talent_submissions_claim_idx ON public.talent_submissions (claim_id);
CREATE INDEX IF NOT EXISTS talent_submissions_talent_idx ON public.talent_submissions (talent_profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS talent_submissions_unsynced_idx ON public.talent_submissions (created_at) WHERE sheet_synced_at IS NULL;

-- One row per item (link, file hash, phone ...); key uses the same normalising rule as the
-- sheet's Evidence items column E, so duplicates match on both sides.
CREATE TABLE IF NOT EXISTS public.talent_submission_items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  submission_id uuid NOT NULL REFERENCES public.talent_submissions(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  kind text NOT NULL CHECK (kind IN ('url','file','phone','text')),
  raw text NOT NULL,
  key text NOT NULL,
  sheet_synced boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (submission_id, key)
);
CREATE INDEX IF NOT EXISTS talent_submission_items_key_idx ON public.talent_submission_items (key);

-- Evidence keys of SUBs the desks numbered by hand before 5 Dec (sent by the sheet script), so
-- website work that repeats old Slack/TF Work evidence is caught before any AI decision.
CREATE TABLE IF NOT EXISTS public.talent_sheet_evidence (
  key text NOT NULL,
  sub_id text NOT NULL,
  synced_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (key, sub_id)
);
ALTER TABLE public.talent_sheet_evidence ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.talent_sheet_evidence TO service_role;

ALTER TABLE public.talent_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.talent_submission_items ENABLE ROW LEVEL SECURITY;
-- Talents see their own SUBs through the dashboard server code (status only, never desk notes,
-- duplicate matches or sheet cells), so direct reads are for admins.
DROP POLICY IF EXISTS "Admins read submissions" ON public.talent_submissions;
CREATE POLICY "Admins read submissions" ON public.talent_submissions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Admins read submission items" ON public.talent_submission_items;
CREATE POLICY "Admins read submission items" ON public.talent_submission_items
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
-- Writes come only from server code (service role) and the functions below.
GRANT SELECT ON public.talent_submissions TO authenticated;
GRANT SELECT ON public.talent_submission_items TO authenticated;
GRANT ALL ON public.talent_submissions TO service_role;
GRANT ALL ON public.talent_submission_items TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.talent_submission_no TO service_role;

ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS sub_id text;
ALTER TABLE public.task_bank ADD COLUMN IF NOT EXISTS client text;

-- Move the counter past a number the sheet already holds (hand-written rows from before 5 Dec).
CREATE OR REPLACE FUNCTION public.talent_submission_bump(p_highest integer)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cur bigint;
BEGIN
  SELECT last_value INTO cur FROM public.talent_submission_no;
  IF p_highest IS NOT NULL AND p_highest >= cur THEN
    PERFORM setval('public.talent_submission_no', p_highest);
    RETURN p_highest + 1;
  END IF;
  RETURN cur + 1;
END $$;
REVOKE ALL ON FUNCTION public.talent_submission_bump(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.talent_submission_bump(integer) TO service_role;

-- Record work for a claim (server code only). A resubmission after "needs changes" keeps the
-- same SUB (the sheet counts it as a send-back); anything else gets a new SUB.
-- p_user: the signed-in talent (website), or null when a desk logs TF Work work.
CREATE OR REPLACE FUNCTION public.record_task_submission(
  p_claim uuid, p_user uuid, p_links text[], p_note text, p_files jsonb, p_source text, p_logged_by text,
  p_message_ids uuid[], p_client text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.task_claims%ROWTYPE;
  s public.talent_submissions%ROWTYPE;
  v_links text[] := ARRAY(SELECT left(trim(x), 600) FROM unnest(coalesce(p_links, '{}')) x WHERE trim(x) <> '');
  v_files jsonb := coalesce(p_files, '[]'::jsonb);
  task_client text;
BEGIN
  SELECT tc.* INTO c FROM public.task_claims tc WHERE tc.id = p_claim FOR UPDATE;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Task not found'; END IF;
  IF p_user IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.talent_profiles p WHERE p.id = c.talent_profile_id AND p.user_id = p_user) THEN
    RAISE EXCEPTION 'Task not found';
  END IF;
  IF c.status NOT IN ('claimed') THEN RAISE EXCEPTION 'This task has already been submitted'; END IF;
  IF cardinality(v_links) = 0 AND jsonb_array_length(v_files) = 0 THEN
    RAISE EXCEPTION 'Add a link or at least one photo of your work';
  END IF;
  IF cardinality(v_links) > 10 OR jsonb_array_length(v_files) > 10 THEN RAISE EXCEPTION 'Up to 10 links and 10 photos'; END IF;
  IF p_source = 'website' AND c.submit_count >= 4 THEN
    RAISE EXCEPTION 'This task has had 3 redos already. Send it to HR in TF Work';
  END IF;
  SELECT client INTO task_client FROM public.task_bank WHERE id = c.task_id;

  IF c.sub_id IS NOT NULL THEN
    SELECT * INTO s FROM public.talent_submissions WHERE sub_id = c.sub_id AND status = 'needs_changes';
  END IF;
  IF s.id IS NOT NULL THEN
    UPDATE public.talent_submissions SET
      links = talent_submissions.links || ARRAY(SELECT x FROM unnest(v_links) x WHERE NOT x = ANY (talent_submissions.links)),
      files = talent_submissions.files || v_files,
      note = coalesce(nullif(left(trim(coalesce(p_note, '')), 1000), ''), talent_submissions.note),
      status = 'in_review', versions = versions + 1, ai_status = 'none', ai_note = NULL,
      work_message_ids = talent_submissions.work_message_ids || coalesce(p_message_ids, '{}'),
      sheet_synced_at = NULL, updated_at = now()
    WHERE id = s.id RETURNING * INTO s;
  ELSE
    INSERT INTO public.talent_submissions (claim_id, talent_profile_id, task_id, task_title, is_entry, source,
      links, note, files, client, logged_by, work_message_ids)
    VALUES (c.id, c.talent_profile_id, c.task_id, c.task_title, c.is_entry, p_source, v_links,
      nullif(left(trim(coalesce(p_note, '')), 1000), ''), v_files, coalesce(nullif(trim(p_client), ''), task_client),
      p_logged_by, coalesce(p_message_ids, '{}'))
    RETURNING * INTO s;
  END IF;

  PERFORM set_config('tf.sub_rpc', '1', true);
  UPDATE public.task_claims SET
    status = 'submitted', status_at = now(), sub_id = s.sub_id,
    proof_url = coalesce(v_links[1], proof_url), proof_note = s.note,
    submitted_at = now(), submit_count = submit_count + 1,
    ai_status = 'skipped', ai_attempts = 0, ai_score = NULL, ai_verdict = NULL,
    ai_feedback = NULL, ai_confidence = NULL, ai_reviewed_at = NULL, reviewed_by = NULL
  WHERE id = c.id;
  PERFORM set_config('tf.sub_rpc', '', true);
  RETURN jsonb_build_object('submission_id', s.id, 'sub_id', s.sub_id, 'version', s.versions, 'claim_id', c.id);
END $$;
REVOKE ALL ON FUNCTION public.record_task_submission(uuid, uuid, text[], text, jsonb, text, text, uuid[], text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_task_submission(uuid, uuid, text[], text, jsonb, text, text, uuid[], text) TO service_role;

-- Older clients (the mobile app) still call submit_task_work(): give that work a SUB too.
CREATE OR REPLACE FUNCTION public.task_claim_ensure_submission()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid text;
BEGIN
  IF coalesce(current_setting('tf.sub_rpc', true), '') = '1' THEN RETURN NEW; END IF;
  IF NEW.status <> 'submitted' OR OLD.status = 'submitted' THEN RETURN NEW; END IF;
  -- Only a real talent submit (it counts a submit); a sheet status move is not new work.
  IF NEW.submit_count <= OLD.submit_count THEN RETURN NEW; END IF;
  -- Same rule as aiMayJudge() in src/lib/talent-submissions.ts: the AI checks only text free
  -- entries; everything else goes to the desk.
  IF NOT (NEW.is_entry AND NEW.task_id ~* '^(WRI-[0-9]+|ADM-01|ADM-04|COM-01|SAL-02)$') THEN
    NEW.ai_status := 'skipped';
  END IF;
  IF NEW.sub_id IS NOT NULL AND EXISTS (SELECT 1 FROM talent_submissions WHERE sub_id = NEW.sub_id AND status = 'needs_changes') THEN
    UPDATE talent_submissions SET
      links = CASE WHEN NEW.proof_url IS NULL OR NEW.proof_url = ANY (links) THEN links ELSE links || NEW.proof_url END,
      status = 'in_review', versions = versions + 1, sheet_synced_at = NULL, updated_at = now()
    WHERE sub_id = NEW.sub_id;
    RETURN NEW;
  END IF;
  INSERT INTO talent_submissions (claim_id, talent_profile_id, task_id, task_title, is_entry, source, links, note, client)
  VALUES (NEW.id, NEW.talent_profile_id, NEW.task_id, NEW.task_title, NEW.is_entry, 'app',
    CASE WHEN NEW.proof_url IS NULL THEN '{}'::text[] ELSE ARRAY[NEW.proof_url] END, NEW.proof_note,
    (SELECT client FROM task_bank WHERE id = NEW.task_id))
  RETURNING sub_id INTO sid;
  NEW.sub_id := sid;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS task_claim_ensure_submission ON public.task_claims;
CREATE TRIGGER task_claim_ensure_submission BEFORE UPDATE OF status ON public.task_claims
  FOR EACH ROW EXECUTE FUNCTION public.task_claim_ensure_submission();
