-- Bill, 27 Nov 2026 (after testing): free entry tasks show as soon as a talent picks their
-- group, and they can claim any of them (one or more, no limit shown). Entry claims are
-- marked is_entry. Once an entry task is approved, paid tasks open at their ladder level
-- (still at most 2 paid tasks held at a time).
CREATE OR REPLACE FUNCTION public.claim_task(p_task_id text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me public.talent_profiles%ROWTYPE;
  t public.task_bank%ROWTYPE;
  new_id uuid;
  entry_done boolean;
BEGIN
  SELECT * INTO me FROM public.talent_profiles WHERE user_id = auth.uid() LIMIT 1;
  IF me.id IS NULL THEN RAISE EXCEPTION 'Build your talent profile first'; END IF;
  SELECT * INTO t FROM public.task_bank WHERE id = p_task_id;
  IF t.id IS NULL OR t.status NOT ILIKE 'live%' THEN RAISE EXCEPTION 'This task is not open right now'; END IF;
  IF me.task_family IS DISTINCT FROM t.family THEN RAISE EXCEPTION 'This task is for another role family'; END IF;
  IF EXISTS (SELECT 1 FROM public.task_claims WHERE talent_profile_id = me.id AND task_id = t.id AND status = 'claimed') THEN
    RAISE EXCEPTION 'You already hold this task';
  END IF;
  entry_done := EXISTS (SELECT 1 FROM public.task_claims WHERE talent_profile_id = me.id AND status IN ('approved','paid'));

  IF NOT entry_done THEN
    -- Free entry stage: any task marked 'free entry' or 'both'.
    IF NOT (t.use_as ILIKE 'free entry%' OR t.use_as ILIKE 'both%') THEN
      RAISE EXCEPTION 'Start with a free entry task. Paid tasks open after one is approved';
    END IF;
    INSERT INTO public.task_claims (task_id, task_title, talent_profile_id, is_entry) VALUES (t.id, t.title, me.id, true) RETURNING id INTO new_id;
    RETURN new_id;
  END IF;

  -- Paid stage.
  IF t.use_as ILIKE 'free entry%' THEN RAISE EXCEPTION 'This task is only used as a free entry task'; END IF;
  IF public.ladder_rank(me.ladder_step) < public.ladder_rank(t.min_level) THEN
    RAISE EXCEPTION 'This task opens at % level', t.min_level;
  END IF;
  IF (SELECT count(*) FROM public.task_claims WHERE talent_profile_id = me.id AND status = 'claimed' AND NOT is_entry) >= 2 THEN
    RAISE EXCEPTION 'You already hold 2 tasks. Submit one in Slack, then claim the next';
  END IF;
  INSERT INTO public.task_claims (task_id, task_title, talent_profile_id) VALUES (t.id, t.title, me.id) RETURNING id INTO new_id;
  RETURN new_id;
END $$;
GRANT EXECUTE ON FUNCTION public.claim_task(text) TO authenticated;
