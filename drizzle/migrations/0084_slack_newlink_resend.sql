CREATE TABLE public.slack_newlink_sends (
  kind text NOT NULL CHECK (kind IN ('talent','student')),
  recipient_id uuid NOT NULL,
  email text NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (kind, recipient_id)
);
GRANT ALL ON public.slack_newlink_sends TO service_role;
ALTER TABLE public.slack_newlink_sends ENABLE ROW LEVEL SECURITY;