-- App Ambassador install counts (28 Nov 2026). The Dear Claire app logs the Play install
-- referrer (utm_source=ambassador, utm_content=<CODE>); Apps Manager exports weekly counts to
-- the Finance Master "Ambassador installs" tab, and the Apps Script syncs them here.
-- Each talent's code is TF + the first 8 characters of their talent profile id (shown on
-- their Referrals page), so no code has to be handed out by hand.

CREATE TABLE IF NOT EXISTS public.ambassador_installs (
  code text NOT NULL,
  app text NOT NULL DEFAULT 'dear-claire',
  week_start date NOT NULL,
  installs integer NOT NULL DEFAULT 0,
  kept_3_days integer NOT NULL DEFAULT 0,
  active_4_of_7 integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (code, app, week_start)
);
ALTER TABLE public.ambassador_installs ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.ambassador_installs TO service_role;
GRANT SELECT ON public.ambassador_installs TO authenticated;
DROP POLICY IF EXISTS "Admins read ambassador installs" ON public.ambassador_installs;
CREATE POLICY "Admins read ambassador installs" ON public.ambassador_installs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.talent_ambassador_code(p_id uuid)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT 'TF' || upper(substr(replace(p_id::text, '-', ''), 1, 8))
$$;

-- For the signed-in talent: their code, totals and the last 4 weeks.
CREATE OR REPLACE FUNCTION public.get_my_ambassador_stats()
RETURNS json LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH me AS (
    SELECT public.talent_ambassador_code(id) AS code FROM public.talent_profiles WHERE user_id = auth.uid() LIMIT 1
  )
  SELECT json_build_object(
    'code', (SELECT code FROM me),
    'installs', coalesce(sum(a.installs), 0),
    'kept', coalesce(sum(a.kept_3_days), 0),
    'active', coalesce(sum(a.active_4_of_7), 0),
    'weeks', coalesce((
      SELECT json_agg(w ORDER BY w.week_start DESC) FROM (
        SELECT week_start, sum(installs) AS installs, sum(kept_3_days) AS kept, sum(active_4_of_7) AS active
        FROM public.ambassador_installs WHERE code = (SELECT code FROM me)
        GROUP BY week_start ORDER BY week_start DESC LIMIT 4
      ) w
    ), '[]'::json)
  )
  FROM public.ambassador_installs a
  WHERE a.code = (SELECT code FROM me)
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_ambassador_stats() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_ambassador_stats() TO authenticated;
