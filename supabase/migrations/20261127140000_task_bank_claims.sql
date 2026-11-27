-- Bill, 27 Nov 2026: tasks come back to the talent dashboard, claim only (no submission).
-- The Finance Master 'Task bank' tab syncs here (public fields only). After their free
-- entry task is approved, talent see live tasks for their own role family and claim ONE at
-- a time. Status (claimed -> submitted -> approved -> paid) is set by HR/GM in the sheet's
-- 'Task claims' tab and synced back. Work is still submitted in Slack (DM) with a WhatsApp copy.

ALTER TABLE public.talent_profiles ADD COLUMN IF NOT EXISTS task_family text;

CREATE TABLE IF NOT EXISTS public.task_bank (
  id text PRIMARY KEY,                 -- sheet Task ID, e.g. DEV-01
  family text NOT NULL,
  title text NOT NULL,                 -- what the talent does
  done_when text,                      -- proof / done when
  use_as text NOT NULL DEFAULT 'both', -- free entry only / paid / both
  trial_pay text,
  status text NOT NULL DEFAULT 'live', -- live / paused / retired
  sort integer NOT NULL DEFAULT 0,
  synced_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.task_bank ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Signed-in users read live tasks" ON public.task_bank;
CREATE POLICY "Signed-in users read live tasks" ON public.task_bank
  FOR SELECT TO authenticated USING (status ILIKE 'live%');
GRANT SELECT ON public.task_bank TO authenticated;
GRANT ALL ON public.task_bank TO service_role;

CREATE TABLE IF NOT EXISTS public.task_claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id text NOT NULL,
  task_title text NOT NULL,
  talent_profile_id uuid NOT NULL REFERENCES public.talent_profiles(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'claimed' CHECK (status IN ('claimed','submitted','approved','paid','released')),
  is_entry boolean NOT NULL DEFAULT false,
  source_ref text UNIQUE,              -- set for rows HR adds in the sheet (e.g. entry tasks)
  fit_score integer CHECK (fit_score BETWEEN 1 AND 5),
  claimed_at timestamptz NOT NULL DEFAULT now(),
  status_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS task_claims_profile_idx ON public.task_claims (talent_profile_id, claimed_at DESC);
ALTER TABLE public.task_claims ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Talent read own task claims" ON public.task_claims;
CREATE POLICY "Talent read own task claims" ON public.task_claims
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.talent_profiles p WHERE p.id = talent_profile_id AND p.user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );
GRANT SELECT ON public.task_claims TO authenticated;
GRANT ALL ON public.task_claims TO service_role;

-- Talent pick the role family their tasks come from.
CREATE OR REPLACE FUNCTION public.set_my_task_family(p_family text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.talent_profiles SET task_family = left(trim(p_family), 80) WHERE user_id = auth.uid();
$$;
GRANT EXECUTE ON FUNCTION public.set_my_task_family(text) TO authenticated;

-- Claim a task: own family, live, usable as a paid task, entry task already approved,
-- at most 2 tasks still at 'claimed', and not the same task twice at once.
CREATE OR REPLACE FUNCTION public.claim_task(p_task_id text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me public.talent_profiles%ROWTYPE;
  t public.task_bank%ROWTYPE;
  new_id uuid;
BEGIN
  SELECT * INTO me FROM public.talent_profiles WHERE user_id = auth.uid() LIMIT 1;
  IF me.id IS NULL THEN RAISE EXCEPTION 'Build your talent profile first'; END IF;
  SELECT * INTO t FROM public.task_bank WHERE id = p_task_id;
  IF t.id IS NULL OR t.status NOT ILIKE 'live%' THEN RAISE EXCEPTION 'This task is not open right now'; END IF;
  IF t.use_as ILIKE 'free entry%' THEN RAISE EXCEPTION 'This task is only used as a free entry task'; END IF;
  IF me.task_family IS DISTINCT FROM t.family THEN RAISE EXCEPTION 'This task is for another role family'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.task_claims WHERE talent_profile_id = me.id AND status IN ('approved','paid')) THEN
    RAISE EXCEPTION 'Paid tasks open after your free entry task is approved';
  END IF;
  IF (SELECT count(*) FROM public.task_claims WHERE talent_profile_id = me.id AND status = 'claimed') >= 2 THEN
    RAISE EXCEPTION 'You already hold 2 tasks. Submit one in Slack, then claim the next';
  END IF;
  IF EXISTS (SELECT 1 FROM public.task_claims WHERE talent_profile_id = me.id AND task_id = t.id AND status = 'claimed') THEN
    RAISE EXCEPTION 'You already hold this task';
  END IF;
  INSERT INTO public.task_claims (task_id, task_title, talent_profile_id) VALUES (t.id, t.title, me.id) RETURNING id INTO new_id;
  RETURN new_id;
END $$;
GRANT EXECUTE ON FUNCTION public.claim_task(text) TO authenticated;

-- "Did this task fit you? (1-5)", once, after the task is submitted.
CREATE OR REPLACE FUNCTION public.rate_task_fit(p_claim uuid, p_score integer)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.task_claims c SET fit_score = p_score
  WHERE c.id = p_claim AND c.fit_score IS NULL AND c.status IN ('submitted','approved','paid') AND p_score BETWEEN 1 AND 5
    AND EXISTS (SELECT 1 FROM public.talent_profiles p WHERE p.id = c.talent_profile_id AND p.user_id = auth.uid());
$$;
GRANT EXECUTE ON FUNCTION public.rate_task_fit(uuid, integer) TO authenticated;
