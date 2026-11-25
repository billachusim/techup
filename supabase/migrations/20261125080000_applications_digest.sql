-- Bill, 25 Nov 2026: staff get one applications digest about three times a day
-- instead of one email per application (to stay within email limits).

CREATE TABLE IF NOT EXISTS public.applications_digest_sends (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  covered_from timestamptz NOT NULL,
  covered_until timestamptz NOT NULL UNIQUE,
  total integer NOT NULL DEFAULT 0,
  sent_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.applications_digest_sends ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.applications_digest_sends FROM anon, authenticated;
GRANT ALL ON public.applications_digest_sends TO service_role;

INSERT INTO public.cron_secrets (job, secret)
VALUES ('applications-digest', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (job) DO NOTHING;

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

SELECT cron.unschedule('applications-digest') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'applications-digest');

-- 08:00, 13:00 and 18:00 UTC = 09:00, 14:00 and 19:00 in Lagos.
SELECT cron.schedule(
  'applications-digest',
  '0 8,13,18 * * *',
  $$
  SELECT net.http_post(
    url := 'https://techfaculty.ng/api/applications-digest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (SELECT secret FROM public.cron_secrets WHERE job = 'applications-digest')
    ),
    body := '{"trigger": "cron"}'::jsonb,
    timeout_milliseconds := 60000
  ) as request_id;
  $$
);
