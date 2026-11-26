-- Bill, 26 Nov 2026: talent see what they have earned, for which task, and its
-- status (Mercor-style Earnings page). The Finance Master stays the source of
-- truth; a Google Apps Script in that sheet pushes verified rows here twice a
-- week via /api/talent-payouts-sync. Talent only ever see their own rows.

CREATE TABLE IF NOT EXISTS public.talent_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Stable key from the sheet, e.g. "PR-017" (one row per payment request).
  source_ref text NOT NULL UNIQUE,
  talent_profile_id uuid REFERENCES public.talent_profiles(id) ON DELETE SET NULL,
  payout_date date,
  task text NOT NULL,
  kind text NOT NULL DEFAULT 'task' CHECK (kind IN ('task', 'bonus', 'commission', 'referral', 'other')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'paid')),
  amount numeric NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'NGN',
  synced_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS talent_payouts_profile_idx ON public.talent_payouts (talent_profile_id);

ALTER TABLE public.talent_payouts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.talent_payouts FROM anon;
GRANT SELECT ON public.talent_payouts TO authenticated;
GRANT ALL ON public.talent_payouts TO service_role;

DROP POLICY IF EXISTS "Talent read own payouts" ON public.talent_payouts;
CREATE POLICY "Talent read own payouts" ON public.talent_payouts
  FOR SELECT TO authenticated
  USING (
    talent_profile_id IN (SELECT id FROM public.talent_profiles WHERE user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );
-- No insert/update/delete policies: only the sync endpoint (service role) writes.

INSERT INTO public.cron_secrets (job, secret)
VALUES ('talent-payouts-sync', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (job) DO NOTHING;

-- Talent referrals: how many real talent profiles named the signed-in talent
-- in "Who invited you?" (by phone, last 10 digits, or by full name). Same
-- rules as the admin tally: unique phone, at least one skill, no self-invite.
CREATE OR REPLACE FUNCTION public.get_my_talent_invites()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH me AS (
    SELECT id, lower(trim(full_name)) AS name_key,
           right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10) AS phone_key
    FROM public.talent_profiles WHERE user_id = auth.uid() LIMIT 1
  ),
  firsts AS (
    SELECT DISTINCT ON (right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10))
      id, invited_by, skills, created_at,
      right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10) AS pk
    FROM public.talent_profiles
    WHERE length(right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10)) = 10
    ORDER BY right(regexp_replace(coalesce(phone, ''), '\D', '', 'g'), 10), created_at
  ),
  mine AS (
    SELECT f.* FROM firsts f, me
    WHERE f.id <> me.id
      AND coalesce(array_length(f.skills, 1), 0) > 0
      AND f.invited_by IS NOT NULL
      AND (
        (length(me.phone_key) = 10 AND right(regexp_replace(f.invited_by, '\D', '', 'g'), 10) = me.phone_key)
        OR lower(regexp_replace(trim(f.invited_by), '\s+', ' ', 'g')) = me.name_key
      )
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM mine),
    'last_7_days', (SELECT count(*) FROM mine WHERE created_at >= now() - interval '7 days'),
    'has_profile', EXISTS (SELECT 1 FROM me)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_talent_invites() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_talent_invites() TO authenticated;
