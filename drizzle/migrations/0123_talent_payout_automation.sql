-- lovable-cron-fallback-reviewed: Owner approved 33 Friday checks to send within 20 minutes of wallet funding in the payout window; preserves the supplied SQL and timing.
-- Automated Friday talent payouts (Bill, 4 Dec 2026).
-- The Thursday pay review's "OK to pay" rows in the Finance Master are locked into a
-- run (payout_runs / payout_items) by the Finance Master Apps Script. From Friday
-- 10:00 WAT the run sends itself through the Flutterwave transfer API once the wallet
-- holds the payable total plus fees. There is no pay button anywhere: the only
-- controls are the hold switch (payout_settings.hold, or the sheet's hold cell) and
-- payout_settings.live_enabled, which stays false until Bill says go for live money.
-- Talents always receive the full approved amount; Flutterwave fees are paid by us.

-- 1. Settings (one row).
CREATE TABLE IF NOT EXISTS public.payout_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  hold boolean NOT NULL DEFAULT false,
  hold_reason text,
  hold_set_by text,
  hold_set_at timestamptz,
  -- Mirror of the Finance Master "Payout control" hold cell (Apps Script keeps it fresh).
  sheet_hold boolean NOT NULL DEFAULT false,
  sheet_hold_note text,
  sheet_synced_at timestamptz,
  -- Live money only after Bill's go. A live key with this false refuses to send.
  live_enabled boolean NOT NULL DEFAULT false,
  live_enabled_note text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.payout_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- 2. Talent payout accounts. One active row per talent; a change adds a new row and
-- keeps the old one, so changed-account and shared-account gates can see history.
CREATE TABLE IF NOT EXISTS public.payout_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  talent_profile_id uuid NOT NULL REFERENCES public.talent_profiles(id) ON DELETE CASCADE,
  holder text NOT NULL DEFAULT 'self' CHECK (holder IN ('self', 'guardian')),
  guardian_name text,
  guardian_whatsapp text,
  bank_code text NOT NULL,
  bank_name text NOT NULL,
  account_number text NOT NULL CHECK (account_number ~ '^[0-9]{10}$'),
  -- Name the bank returned through Flutterwave's account check.
  account_name text,
  resolved_at timestamptz,
  entered_by uuid,
  entered_via text NOT NULL DEFAULT 'talent' CHECK (entered_via IN ('talent', 'staff')),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  replaced_at timestamptz,
  CHECK (holder = 'self' OR (guardian_name IS NOT NULL AND guardian_whatsapp IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS payout_accounts_one_active ON public.payout_accounts (talent_profile_id) WHERE active;
CREATE INDEX IF NOT EXISTS payout_accounts_number_idx ON public.payout_accounts (bank_code, account_number);

-- 3. Runs and their locked items.
CREATE TABLE IF NOT EXISTS public.payout_runs (
  id text PRIMARY KEY CHECK (id ~ '^RUN-[0-9]{4}-[0-9]{2}-[0-9]{2}(-[A-Z])?$'),
  pay_date date NOT NULL,
  mode text NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'live')),
  status text NOT NULL DEFAULT 'locked'
    CHECK (status IN ('locked', 'short', 'held', 'sending', 'sent', 'done', 'cancelled')),
  locked_at timestamptz NOT NULL DEFAULT now(),
  payable_total numeric NOT NULL DEFAULT 0,
  fee_total numeric NOT NULL DEFAULT 0,
  required_balance numeric NOT NULL DEFAULT 0,
  last_balance numeric,
  last_checked_at timestamptz,
  short_alerted_at timestamptz,
  started_at timestamptz,
  finished_at timestamptz,
  note text
);

CREATE TABLE IF NOT EXISTS public.payout_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id text NOT NULL REFERENCES public.payout_runs(id) ON DELETE CASCADE,
  pr_id text NOT NULL,
  sheet_row integer,
  talent_profile_id uuid REFERENCES public.talent_profiles(id) ON DELETE SET NULL,
  payee text,
  task text,
  category text,
  contact text,
  amount numeric NOT NULL CHECK (amount > 0),
  -- Copied from the run: test-mode rows never count as paid for live money.
  live boolean NOT NULL DEFAULT false,
  fraud_open boolean NOT NULL DEFAULT false,
  cleared boolean NOT NULL DEFAULT false,
  cleared_note text,
  -- Gate result, worked out again before every send attempt.
  gate text NOT NULL DEFAULT 'wait' CHECK (gate IN ('ok', 'check', 'blocked', 'wait')),
  gate_reasons text[] NOT NULL DEFAULT '{}',
  gated_at timestamptz,
  -- Account the money went to (copied at send time).
  account_id uuid REFERENCES public.payout_accounts(id) ON DELETE SET NULL,
  bank_code text,
  bank_name text,
  account_number text,
  account_name text,
  reference text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'sending', 'sent', 'paid', 'failed', 'rolled', 'cancelled')),
  flw_transfer_id bigint,
  fee numeric,
  failure text,
  sent_at timestamptz,
  paid_at timestamptz,
  sheet_synced_at timestamptz,
  slack_noted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (run_id, pr_id)
);
CREATE INDEX IF NOT EXISTS payout_items_status_idx ON public.payout_items (status);
-- A payment request can be sent with live money at most once, ever, across all runs.
CREATE UNIQUE INDEX IF NOT EXISTS payout_items_pr_paid_once ON public.payout_items (pr_id) WHERE live AND status IN ('sending', 'sent', 'paid');

-- 4. Audit log of every run step, alert and hold change.
CREATE TABLE IF NOT EXISTS public.payout_events (
  id bigserial PRIMARY KEY,
  run_id text,
  kind text NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS payout_events_run_idx ON public.payout_events (run_id, created_at DESC);

-- 5. Access. Talent read only their own payout accounts; admins read everything.
-- All writes go through server code (service role); no client write policies.
ALTER TABLE public.payout_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payout_events ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.payout_settings, public.payout_accounts, public.payout_runs, public.payout_items, public.payout_events FROM anon;
GRANT SELECT ON public.payout_settings, public.payout_accounts, public.payout_runs, public.payout_items, public.payout_events TO authenticated;
GRANT ALL ON public.payout_settings, public.payout_accounts, public.payout_runs, public.payout_items, public.payout_events TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.payout_events_id_seq TO service_role;

DROP POLICY IF EXISTS "Admins read payout settings" ON public.payout_settings;
CREATE POLICY "Admins read payout settings" ON public.payout_settings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Talent read own payout accounts" ON public.payout_accounts;
CREATE POLICY "Talent read own payout accounts" ON public.payout_accounts
  FOR SELECT TO authenticated
  USING (
    talent_profile_id IN (SELECT id FROM public.talent_profiles WHERE user_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin')
  );

DROP POLICY IF EXISTS "Admins read payout runs" ON public.payout_runs;
CREATE POLICY "Admins read payout runs" ON public.payout_runs
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins read payout items" ON public.payout_items;
CREATE POLICY "Admins read payout items" ON public.payout_items
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins read payout events" ON public.payout_events;
CREATE POLICY "Admins read payout events" ON public.payout_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 6. Schedule. The secret only lets the schedule start the job.
INSERT INTO public.cron_secrets (job, secret)
VALUES ('talent-payouts-run', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (job) DO NOTHING;

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule(jobid) FROM cron.job WHERE jobname IN ('talent-payouts-send', 'talent-payouts-status', 'talent-payouts-reconcile');

-- Fridays every 20 minutes 10:00-20:40 WAT: send once the wallet is funded.
SELECT cron.schedule('talent-payouts-send', '*/20 9-19 * * 5', $$
  SELECT net.http_post(
    url := 'https://techfaculty.ng/api/talent-payouts-run',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.cron_secrets WHERE job = 'talent-payouts-run')),
    body := '{"action": "send"}'::jsonb,
    timeout_milliseconds := 120000);
$$);

-- Every hour at :10: settle sent transfers (SUCCESSFUL / FAILED) and send Slack notes.
SELECT cron.schedule('talent-payouts-status', '10 * * * *', $$
  SELECT net.http_post(
    url := 'https://techfaculty.ng/api/talent-payouts-run',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.cron_secrets WHERE job = 'talent-payouts-run')),
    body := '{"action": "status"}'::jsonb,
    timeout_milliseconds := 120000);
$$);

-- Daily 07:30 WAT: read-only check that every Flutterwave transfer matches one of ours.
SELECT cron.schedule('talent-payouts-reconcile', '30 6 * * *', $$
  SELECT net.http_post(
    url := 'https://techfaculty.ng/api/talent-payouts-run',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.cron_secrets WHERE job = 'talent-payouts-run')),
    body := '{"action": "reconcile"}'::jsonb,
    timeout_milliseconds := 120000);
$$);
