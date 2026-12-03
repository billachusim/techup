-- Tech Faculty app: team desks, submission threads, history import, weekly work check, data consent (Bill, 3 Dec 2026).
-- Additive only. Nothing the website uses changes; triggers on task_claims and talent_payouts never block a write.
--
-- Desks: every member gets their own chat with each Tech Faculty desk that fits them:
--   support (everyone), hr (talents), accounts (talents and businesses), gm (businesses).
--   Staff linked to a desk in app_staff_desks get its notifications; every staff member can read and answer.
-- Submission threads: one chat per task claim, where the talent and reviewers talk about that piece of work.
-- History: staff import our own past conversations (Slack DMs, WhatsApp Business, website records) into the desks.
-- Messages carry a source ('app' for anything typed in the app); members can only send 'app' messages.

-- ---------- Columns ----------
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS desk text;
ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS claim_id uuid REFERENCES public.task_claims(id) ON DELETE SET NULL;
ALTER TABLE public.app_conversations DROP CONSTRAINT IF EXISTS app_conversations_desk_check;
ALTER TABLE public.app_conversations ADD CONSTRAINT app_conversations_desk_check
  CHECK (desk IS NULL OR desk IN ('support','hr','accounts','gm'));
ALTER TABLE public.app_conversations DROP CONSTRAINT IF EXISTS app_conversations_kind_check;
ALTER TABLE public.app_conversations ADD CONSTRAINT app_conversations_kind_check
  CHECK (kind IN ('support','channel','direct','project','submission'));
UPDATE public.app_conversations SET desk = 'support' WHERE kind = 'support' AND desk IS NULL;
DROP INDEX IF EXISTS public.app_conversations_one_support;
CREATE UNIQUE INDEX IF NOT EXISTS app_conversations_one_desk ON public.app_conversations (owner_user_id, desk) WHERE kind = 'support';
CREATE UNIQUE INDEX IF NOT EXISTS app_conversations_one_claim ON public.app_conversations (claim_id) WHERE kind = 'submission';

ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'app';
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS source_ref text;
ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS author_label text CHECK (char_length(author_label) <= 80);
ALTER TABLE public.app_messages DROP CONSTRAINT IF EXISTS app_messages_source_check;
ALTER TABLE public.app_messages ADD CONSTRAINT app_messages_source_check
  CHECK (source IN ('app','system','summary','slack','whatsapp','website','email'));
CREATE UNIQUE INDEX IF NOT EXISTS app_messages_source_ref ON public.app_messages (conversation_id, source, source_ref) WHERE source_ref IS NOT NULL;

DROP POLICY IF EXISTS "app messages send" ON public.app_messages;
CREATE POLICY "app messages send" ON public.app_messages FOR INSERT TO authenticated
  WITH CHECK (sender_id = auth.uid() AND source = 'app' AND source_ref IS NULL AND author_label IS NULL
              AND public.app_can_post(conversation_id));

-- ---------- Tables ----------
-- Which staff answer which desk (they get its notifications; all staff can still read every desk).
CREATE TABLE IF NOT EXISTS public.app_staff_desks (
  desk text NOT NULL CHECK (desk IN ('support','hr','accounts','gm')),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (desk, user_id)
);
ALTER TABLE public.app_staff_desks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app staff desks staff" ON public.app_staff_desks;
CREATE POLICY "app staff desks staff" ON public.app_staff_desks FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
GRANT SELECT, INSERT, DELETE ON public.app_staff_desks TO authenticated;
GRANT ALL ON public.app_staff_desks TO service_role;

-- A member's choice about anonymised use of their work conversations for AI research and data licensing.
CREATE TABLE IF NOT EXISTS public.app_data_consent (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  ai_research boolean NOT NULL,
  decided_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_data_consent ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app consent own" ON public.app_data_consent;
CREATE POLICY "app consent own" ON public.app_data_consent FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
GRANT SELECT ON public.app_data_consent TO authenticated;
GRANT ALL ON public.app_data_consent TO service_role;