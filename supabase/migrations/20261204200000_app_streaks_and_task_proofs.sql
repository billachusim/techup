-- Redesign (Bill, 4 Dec 2026: streaks, rewards, gamification; photo proof for tasks).
-- 1) Activity days for streaks: one row per user per day with real work or study.
--    Streak rewards are paid in money once Bill sets amounts in app_reward_settings (below).
-- 2) Private task-proofs bucket: talents upload photo proof from the app; reviewers and the
--    AI check open it through a signed link the app attaches to the submission.

-- ---------- Streaks ----------
CREATE TABLE IF NOT EXISTS public.app_activity_days (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day date NOT NULL,
  kinds text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, day)
);
ALTER TABLE public.app_activity_days ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own activity" ON public.app_activity_days;
CREATE POLICY "own activity" ON public.app_activity_days FOR SELECT USING (user_id = auth.uid());

CREATE TABLE IF NOT EXISTS public.app_streak_freezes (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  available integer NOT NULL DEFAULT 1 CHECK (available BETWEEN 0 AND 3),
  used_days date[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_streak_freezes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own freezes" ON public.app_streak_freezes;
CREATE POLICY "own freezes" ON public.app_streak_freezes FOR SELECT USING (user_id = auth.uid());

-- Kinds the app logs: task (submitted), assignment (class work sent), class (class opened),
-- messages (read), invite (invite copied). Lagos day boundaries.
CREATE OR REPLACE FUNCTION public.app_log_activity(p_kind text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d date := (now() AT TIME ZONE 'Africa/Lagos')::date;
BEGIN
  IF auth.uid() IS NULL OR p_kind NOT IN ('task','assignment','class','messages','invite') THEN RETURN; END IF;
  INSERT INTO app_activity_days (user_id, day, kinds) VALUES (auth.uid(), d, ARRAY[p_kind])
  ON CONFLICT (user_id, day) DO UPDATE
    SET kinds = CASE WHEN p_kind = ANY (app_activity_days.kinds) THEN app_activity_days.kinds
                     ELSE app_activity_days.kinds || p_kind END;
END $$;

-- Current and best streak. A day counts when it has any kind except plain 'messages'.
-- One freeze (refilled each Monday, max 1) covers a single missed day.
CREATE OR REPLACE FUNCTION public.app_my_streak()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Africa/Lagos')::date;
  days date[];
  freezes int;
  cur int := 0; best int := 0; run int := 0;
  d date; prev date := NULL;
  week jsonb := '[]'::jsonb;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NULL; END IF;
  SELECT array_agg(day ORDER BY day) INTO days FROM app_activity_days
   WHERE user_id = auth.uid() AND kinds && ARRAY['task','assignment','class','invite'];
  SELECT COALESCE((SELECT available FROM app_streak_freezes WHERE user_id = auth.uid()), 1) INTO freezes;
  days := COALESCE(days, '{}');
  FOREACH d IN ARRAY days LOOP
    IF prev IS NOT NULL AND d = prev + 1 THEN run := run + 1;
    ELSIF prev IS NOT NULL AND d = prev + 2 THEN run := run + 1; -- a single gap day is bridged by a freeze
    ELSE run := 1; END IF;
    best := GREATEST(best, run);
    prev := d;
  END LOOP;
  IF prev IS NOT NULL AND (prev = today OR prev = today - 1 OR (prev = today - 2 AND freezes > 0)) THEN cur := run; END IF;
  FOR i IN REVERSE 6..0 LOOP
    week := week || to_jsonb((today - i) = ANY (days));
  END LOOP;
  RETURN jsonb_build_object('current', cur, 'best', best, 'today', today = ANY (days), 'freezes', freezes, 'week', week);
END $$;

GRANT EXECUTE ON FUNCTION public.app_log_activity(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.app_my_streak() TO authenticated;

-- ---------- Task proof photos ----------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('task-proofs', 'task-proofs', false, 15728640, ARRAY['image/jpeg','image/png','image/heic','image/webp','video/mp4','video/quicktime'])
ON CONFLICT (id) DO NOTHING;

-- Files go under <user id>/...; the owner can write and read their own, staff can read all.
DROP POLICY IF EXISTS "task proofs: own upload" ON storage.objects;
CREATE POLICY "task proofs: own upload" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'task-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "task proofs: own or staff read" ON storage.objects;
CREATE POLICY "task proofs: own or staff read" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'task-proofs' AND ((storage.foldername(name))[1] = auth.uid()::text
         OR public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'recruiter')));

-- ---------- Reward amounts (Bill, 4 Dec 2026: every reward is real money; no points) ----------
-- One row per reward type. The app shows a type as a wallet credit only when active and an
-- amount is set; otherwise it shows "coming soon". Bill sets amounts here (NGN, and USD for
-- international users). Seeded active only for rules already in force.
CREATE TABLE IF NOT EXISTS public.app_reward_settings (
  reward_type text PRIMARY KEY,
  label text NOT NULL,
  trigger_text text,
  amount_ngn numeric,
  amount_usd numeric,
  active boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_reward_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anyone signed in reads rewards" ON public.app_reward_settings;
CREATE POLICY "anyone signed in reads rewards" ON public.app_reward_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "admins edit rewards" ON public.app_reward_settings;
CREATE POLICY "admins edit rewards" ON public.app_reward_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.app_reward_settings (reward_type, label, trigger_text, amount_ngn, active, sort) VALUES
  ('milestone_10', 'Milestone bonus: 10 tasks', '10 approved tasks', 5000, true, 10),
  ('milestone_25', 'Milestone bonus: 25 tasks', '25 approved tasks, plus a certificate', 7000, true, 11),
  ('milestone_50', 'Milestone bonus: 50 tasks', '50 approved tasks, plus Tech Faculty merch', 10000, true, 12),
  ('referral', 'Invite and earn', 'A talent you invited gets their first paid task approved', 500, true, 20),
  ('dash_bonus', 'Dash bonus', 'Fast, high-quality work (₦500 to ₦1,000)', 500, true, 21),
  ('streak_7', 'Streak reward', 'A 7-day work or study streak', NULL, false, 30),
  ('streak_30', 'Streak reward: 30 days', 'A 30-day work or study streak', NULL, false, 31),
  ('daily_mission', 'Daily mission', 'Finish all of today''s missions', NULL, false, 40),
  ('challenge_daily', 'Daily challenge prize', 'Win the daily challenge', NULL, false, 50),
  ('challenge_weekly', 'Weekly challenge prize', 'Win the weekly challenge', NULL, false, 51),
  ('league_weekly', 'League prize', 'Finish top of your weekly league', NULL, false, 60),
  ('course_finished', 'Learning reward', 'Finish a course', NULL, false, 70)
ON CONFLICT (reward_type) DO NOTHING;

-- Display rate for showing the other currency underneath (naira per US dollar). Set by staff;
-- when empty the app shows one currency only.
CREATE TABLE IF NOT EXISTS public.app_money_settings (
  key text PRIMARY KEY,
  value numeric,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_money_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "anyone signed in reads money settings" ON public.app_money_settings;
CREATE POLICY "anyone signed in reads money settings" ON public.app_money_settings FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "admins edit money settings" ON public.app_money_settings;
CREATE POLICY "admins edit money settings" ON public.app_money_settings FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.app_money_settings (key, value) VALUES ('ngn_per_usd', NULL) ON CONFLICT (key) DO NOTHING;
-- Multi-country display (Nigeria, Ghana, Kenya, South Africa, Rwanda): naira per unit of each
-- currency, display only. Pay stays in naira; empty means the app shows naira.
INSERT INTO public.app_money_settings (key, value) VALUES
  ('ngn_per_ghs', NULL), ('ngn_per_kes', NULL), ('ngn_per_zar', NULL), ('ngn_per_rwf', NULL)
ON CONFLICT (key) DO NOTHING;
