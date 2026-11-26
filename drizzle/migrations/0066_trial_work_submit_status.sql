DROP POLICY IF EXISTS "Talent log own deliverables" ON public.talent_deliverables;
CREATE POLICY "Talent log own deliverables"
ON public.talent_deliverables FOR INSERT TO authenticated
WITH CHECK (
  status = 'submitted'
  AND EXISTS (SELECT 1 FROM public.talent_profiles p WHERE p.id = talent_deliverables.talent_profile_id AND p.user_id = auth.uid())
  AND EXISTS (
    SELECT 1 FROM public.role_matches m
    JOIN public.talent_profiles p2 ON p2.id = m.talent_profile_id
    WHERE m.role_id = talent_deliverables.role_id AND p2.user_id = auth.uid() AND m.status = 'trial'
  )
);