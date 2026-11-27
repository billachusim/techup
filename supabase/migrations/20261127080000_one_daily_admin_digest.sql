-- Bill, 27 Nov 2026: to save the site's email quota, every email that goes to Bill
-- (hiring briefs, intro requests, paid orders, applications) is held and sent in ONE
-- morning digest at 07:00 Lagos time. Emails to users, talent and clients still go
-- out instantly.

CREATE TABLE IF NOT EXISTS public.admin_email_queue (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template text NOT NULL,
  subject text NOT NULL,
  body_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  digest_day date
);
CREATE INDEX IF NOT EXISTS admin_email_queue_pending_idx ON public.admin_email_queue (created_at) WHERE digest_day IS NULL;
ALTER TABLE public.admin_email_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_email_queue FROM anon, authenticated;
GRANT ALL ON public.admin_email_queue TO service_role;

-- Applications now go in the same 07:00 morning digest, so the 3-times-a-day
-- applications email stops.
SELECT cron.unschedule('applications-digest') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'applications-digest');
