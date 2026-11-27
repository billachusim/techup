-- Bill, 27 Nov 2026: dashboard tasks follow the Talent Ladder. HR/GM set each talent's level
-- (Trial, Contractor, Pro, Expert, Specialist) in the Finance Master 'Talent levels' tab; it
-- syncs here. Tasks can carry a Contractor pay and a minimum level; talent see tasks and pay
-- for their own level.
ALTER TABLE public.talent_profiles ADD COLUMN IF NOT EXISTS ladder_step text NOT NULL DEFAULT 'Trial';
ALTER TABLE public.task_bank ADD COLUMN IF NOT EXISTS contractor_pay text;
ALTER TABLE public.task_bank ADD COLUMN IF NOT EXISTS min_level text NOT NULL DEFAULT 'Trial';

CREATE OR REPLACE FUNCTION public.ladder_rank(p_step text)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE lower(coalesce(trim(p_step), 'trial'))
    WHEN 'contractor' THEN 1 WHEN 'pro' THEN 2 WHEN 'expert' THEN 3 WHEN 'specialist' THEN 4 ELSE 0 END;
$$;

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
  IF public.ladder_rank(me.ladder_step) < public.ladder_rank(t.min_level) THEN
    RAISE EXCEPTION 'This task opens at % level', t.min_level;
  END IF;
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
