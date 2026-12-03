-- Talent onboarding on autopilot (Bill, 3 Dec 2026).
-- 1. Talent submit their work on the dashboard (a link plus a short note).
-- 2. The AI checks it. A confident pass approves a FREE ENTRY task by itself (unlocks paid
--    tasks); unsure work waits for HR. Paid tasks are never approved by the AI: its check is a
--    note for HR/GM/CAO, who approve as before in the Finance Master.
-- 3. Contractor: once the entry task is approved, the talent is in Slack and ₦20,000 of task
--    pay is approved, they accept the Contractor terms on the dashboard and move up.

ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS proof_url text;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS proof_note text;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS submitted_at timestamptz;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS submit_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_status text NOT NULL DEFAULT 'none'
  CHECK (ai_status IN ('none','pending','running','done','needs_staff','failed','skipped'));
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_attempts integer NOT NULL DEFAULT 0;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_score integer;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_verdict text;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_feedback text;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_confidence numeric;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS ai_reviewed_at timestamptz;
ALTER TABLE public.task_claims ADD COLUMN IF NOT EXISTS reviewed_by text;
CREATE INDEX IF NOT EXISTS task_claims_ai_queue_idx ON public.task_claims (submitted_at) WHERE status = 'submitted';

ALTER TABLE public.talent_profiles ADD COLUMN IF NOT EXISTS contractor_terms_at timestamptz;

-- Talent: submit (or resubmit after "needs changes") the work for one of their own claims.
-- At most 4 submissions per claim (the first plus 3 redos).
CREATE OR REPLACE FUNCTION public.submit_task_work(p_claim uuid, p_url text, p_note text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.task_claims%ROWTYPE;
  link text := left(trim(coalesce(p_url, '')), 600);
BEGIN
  SELECT tc.* INTO c FROM public.task_claims tc
  JOIN public.talent_profiles p ON p.id = tc.talent_profile_id
  WHERE tc.id = p_claim AND p.user_id = auth.uid();
  IF c.id IS NULL THEN RAISE EXCEPTION 'Task not found'; END IF;
  IF c.status <> 'claimed' THEN RAISE EXCEPTION 'This task has already been submitted'; END IF;
  IF link !~* '^https?://[^ ]+\.[^ ]+' THEN RAISE EXCEPTION 'Paste a link to your work (Google Doc, Drive, post or video link)'; END IF;
  IF c.submit_count >= 4 THEN RAISE EXCEPTION 'This task has had 3 redos already. Send it to us in Slack and HR will look at it'; END IF;
  UPDATE public.task_claims SET
    status = 'submitted', status_at = now(), proof_url = link,
    proof_note = nullif(left(trim(coalesce(p_note, '')), 1000), ''),
    submitted_at = now(), submit_count = submit_count + 1,
    ai_status = 'pending', ai_attempts = 0, ai_score = NULL, ai_verdict = NULL,
    ai_feedback = NULL, ai_confidence = NULL, ai_reviewed_at = NULL, reviewed_by = NULL
  WHERE id = c.id;
END $$;
REVOKE ALL ON FUNCTION public.submit_task_work(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_task_work(uuid, text, text) TO authenticated;

-- Talent: accept the Contractor terms once every condition is met. Moves them to Contractor.
CREATE OR REPLACE FUNCTION public.accept_contractor_terms()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me public.talent_profiles%ROWTYPE;
  approved_pay numeric;
BEGIN
  SELECT * INTO me FROM public.talent_profiles WHERE user_id = auth.uid() LIMIT 1;
  IF me.id IS NULL THEN RAISE EXCEPTION 'Build your talent profile first'; END IF;
  IF public.ladder_rank(me.ladder_step) >= 1 THEN RETURN me.ladder_step; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.task_claims WHERE talent_profile_id = me.id AND status IN ('approved','paid')) THEN
    RAISE EXCEPTION 'Your free entry task needs to be approved first';
  END IF;
  IF me.slack_user_id IS NULL THEN RAISE EXCEPTION 'Join our Slack first. You need it to work as a Contractor'; END IF;
  SELECT coalesce(sum(amount), 0) INTO approved_pay FROM public.talent_payouts
  WHERE talent_profile_id = me.id AND kind = 'task' AND status IN ('approved','paid');
  IF approved_pay < 20000 THEN RAISE EXCEPTION 'Contractor opens when your approved task pay reaches ₦20,000'; END IF;
  UPDATE public.talent_profiles SET ladder_step = 'Contractor', contractor_terms_at = now() WHERE id = me.id;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, target_id, subject, details)
  VALUES ('automation', 'talent.contractor_terms_accepted', 'talent_profiles', me.id::text, me.full_name,
          jsonb_build_object('approved_task_pay', approved_pay));
  RETURN 'Contractor';
END $$;
REVOKE ALL ON FUNCTION public.accept_contractor_terms() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_contractor_terms() TO authenticated;

-- The dashboard asks for the Contractor progress (approved task pay) without reading the ledger.
CREATE OR REPLACE FUNCTION public.my_contractor_progress()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'step', p.ladder_step,
    'in_slack', p.slack_user_id IS NOT NULL,
    'entry_approved', EXISTS (SELECT 1 FROM public.task_claims c WHERE c.talent_profile_id = p.id AND c.status IN ('approved','paid')),
    'approved_pay', coalesce((SELECT sum(amount) FROM public.talent_payouts t WHERE t.talent_profile_id = p.id AND t.kind = 'task' AND t.status IN ('approved','paid')), 0),
    'terms_at', p.contractor_terms_at
  )
  FROM public.talent_profiles p WHERE p.user_id = auth.uid() LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.my_contractor_progress() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_contractor_progress() TO authenticated;
