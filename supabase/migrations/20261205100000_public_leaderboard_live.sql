-- Live talent leaderboard (Bill, 4 Dec 2026: "When does the leaderboard update? It's been over a week").
-- The board was a hand-edited file refreshed on Wednesdays. From December it reads approved
-- paid task claims straight from the database every time the page loads; November stays as the
-- published baseline in src/data/talent-leaderboard.ts. Privacy: first name and city only,
-- never surnames, phones or pay. Free entry tasks are not counted (paid work only).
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
    SELECT c.talent_profile_id,
           (c.status_at AT TIME ZONE 'Africa/Lagos')::date AS d,
           b.family
    FROM public.task_claims c
    LEFT JOIN public.task_bank b ON b.id = c.task_id
    WHERE c.status IN ('approved', 'paid')
      AND NOT c.is_entry
      AND c.status_at >= timestamptz '2026-12-01 00:00:00+01'
  )
  SELECT split_part(trim(p.full_name), ' ', 1) AS first_name,
         nullif(trim(p.city), '') AS city,
         p.ladder_step AS step,
         mode() WITHIN GROUP (ORDER BY d.family) AS family,
         count(*)::int AS tasks,
         count(*) FILTER (
           WHERE date_trunc('month', d.d) = date_trunc('month', (now() AT TIME ZONE 'Africa/Lagos')::date)
         )::int AS month_tasks,
         max(d.d) AS last_active,
         array_agg(DISTINCT (date_trunc('week', d.d))::date ORDER BY (date_trunc('week', d.d))::date) AS active_weeks
  FROM done d
  JOIN public.talent_profiles p ON p.id = d.talent_profile_id
  GROUP BY p.id, p.full_name, p.city, p.ladder_step;
$function$;

REVOKE ALL ON FUNCTION public.public_leaderboard_live() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_leaderboard_live() TO anon, authenticated;
