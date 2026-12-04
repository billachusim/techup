-- Live leaderboard, take 2 (4 Dec 2026). Paid task work is approved through Finance Master
-- "Payment requests" (synced into talent_payouts every few hours), not through task_claims,
-- which only had 1 approved paid claim in December. Same rule as the old hand-made board:
-- task pay rows (not bonuses, referrals, staff or transport) once PAID, from 1 Dec 2026.
-- One pay row counts as one task. First name and city only; no pay amounts leave the database.
CREATE OR REPLACE FUNCTION public.public_leaderboard_live()
RETURNS TABLE (
  first_name text,
  city text,
  step text,
  family text,
  tasks integer,
  month_tasks integer,
  last_active date,
  active_weeks date[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  WITH done AS (
    SELECT t.talent_profile_id, t.payout_date AS d
    FROM public.talent_payouts t
    WHERE t.talent_profile_id IS NOT NULL
      AND t.kind = 'task'
      AND t.status = 'paid'
      AND t.payout_date >= date '2026-12-01'
  )
  SELECT split_part(trim(p.full_name), ' ', 1) AS first_name,
         nullif(trim(p.city), '') AS city,
         p.ladder_step AS step,
         p.task_family AS family,
         count(*)::int AS tasks,
         count(*) FILTER (
           WHERE date_trunc('month', d.d) = date_trunc('month', (now() AT TIME ZONE 'Africa/Lagos')::date)
         )::int AS month_tasks,
         max(d.d) AS last_active,
         array_agg(DISTINCT (date_trunc('week', d.d))::date ORDER BY (date_trunc('week', d.d))::date) AS active_weeks
  FROM done d
  JOIN public.talent_profiles p ON p.id = d.talent_profile_id
  GROUP BY p.id, p.full_name, p.city, p.ladder_step, p.task_family;
$function$;

REVOKE ALL ON FUNCTION public.public_leaderboard_live() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_leaderboard_live() TO anon, authenticated;
