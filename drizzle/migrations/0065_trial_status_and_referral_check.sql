DROP POLICY IF EXISTS "Talent edit own submitted deliverables" ON public.talent_deliverables;
CREATE POLICY "Talent edit own submitted deliverables"
ON public.talent_deliverables FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.talent_profiles p WHERE p.id = talent_profile_id AND p.user_id = auth.uid()) AND status = 'submitted')
WITH CHECK (EXISTS (SELECT 1 FROM public.talent_profiles p WHERE p.id = talent_profile_id AND p.user_id = auth.uid()) AND status = 'submitted');

REVOKE EXECUTE ON FUNCTION public.is_referral_eligible(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_referral_eligible(uuid) TO service_role;