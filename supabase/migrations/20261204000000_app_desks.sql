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

-- ---------- Helpers ----------
CREATE OR REPLACE FUNCTION public.app_desk_label(p_desk text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_desk WHEN 'hr' THEN 'Tech Faculty HR' WHEN 'accounts' THEN 'Tech Faculty Accounts'
                     WHEN 'gm' THEN 'Tech Faculty GM' ELSE 'Tech Faculty support' END
$$;

-- Desks a person can use.
CREATE OR REPLACE FUNCTION public.app_desks_for(p_user uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT array_remove(ARRAY[
    'support',
    CASE WHEN 'talents' = ANY (a) THEN 'hr' END,
    CASE WHEN 'talents' = ANY (a) OR 'businesses' = ANY (a) THEN 'accounts' END,
    CASE WHEN 'businesses' = ANY (a) THEN 'gm' END
  ], NULL)
  FROM (SELECT public.app_user_audiences(p_user) AS a) x
$$;

-- Create (or find) a member's chat with a desk. Internal: callers check who may open what.
CREATE OR REPLACE FUNCTION public.app_ensure_desk(p_user uuid, p_desk text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF p_desk NOT IN ('support','hr','accounts','gm') THEN RAISE EXCEPTION 'Unknown desk'; END IF;
  SELECT id INTO cid FROM public.app_conversations WHERE kind = 'support' AND owner_user_id = p_user AND desk = p_desk;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, desk, title, owner_user_id, created_by)
    VALUES ('support', p_desk, public.app_desk_label(p_desk), p_user, p_user)
    ON CONFLICT (owner_user_id, desk) WHERE kind = 'support' DO NOTHING
    RETURNING id INTO cid;
    IF cid IS NULL THEN
      SELECT id INTO cid FROM public.app_conversations WHERE kind = 'support' AND owner_user_id = p_user AND desk = p_desk;
    END IF;
  END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id) VALUES (cid, p_user) ON CONFLICT DO NOTHING;
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
  SELECT cid, s.user_id, 'moderator' FROM public.app_staff_desks s WHERE s.desk = p_desk AND s.user_id <> p_user
  ON CONFLICT (conversation_id, user_id) DO NOTHING;
  RETURN cid;
END $$;

-- Create (or find) the review thread for one task claim.
CREATE OR REPLACE FUNCTION public.app_ensure_claim_chat(p_claim uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; owner uuid; ttl text;
BEGIN
  SELECT tp.user_id, c.task_title INTO owner, ttl
    FROM public.task_claims c JOIN public.talent_profiles tp ON tp.id = c.talent_profile_id
   WHERE c.id = p_claim;
  IF owner IS NULL THEN RETURN NULL; END IF;
  SELECT id INTO cid FROM public.app_conversations WHERE kind = 'submission' AND claim_id = p_claim;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, desk, title, owner_user_id, created_by, claim_id)
    VALUES ('submission', 'hr', left('Review: ' || coalesce(ttl, 'task'), 120), owner, owner, p_claim)
    ON CONFLICT (claim_id) WHERE kind = 'submission' DO NOTHING
    RETURNING id INTO cid;
    IF cid IS NULL THEN SELECT id INTO cid FROM public.app_conversations WHERE kind = 'submission' AND claim_id = p_claim; END IF;
  END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id) VALUES (cid, owner) ON CONFLICT DO NOTHING;
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
  SELECT cid, s.user_id, 'moderator' FROM public.app_staff_desks s WHERE s.desk = 'hr' AND s.user_id <> owner
  ON CONFLICT (conversation_id, user_id) DO NOTHING;
  RETURN cid;
END $$;

-- Post a message from a desk (no sender). Same source_ref twice is ignored.
CREATE OR REPLACE FUNCTION public.app_post_system(p_conv uuid, p_body text, p_ref text DEFAULT NULL,
  p_source text DEFAULT 'system', p_label text DEFAULT NULL, p_at timestamptz DEFAULT NULL, p_sender uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mid uuid;
BEGIN
  IF p_conv IS NULL OR coalesce(trim(p_body), '') = '' THEN RETURN NULL; END IF;
  INSERT INTO public.app_messages (conversation_id, sender_id, body, source, source_ref, author_label, created_at)
  VALUES (p_conv, p_sender, left(p_body, 4000), p_source, p_ref, left(p_label, 80), coalesce(p_at, now()))
  ON CONFLICT (conversation_id, source, source_ref) WHERE source_ref IS NOT NULL DO NOTHING
  RETURNING id INTO mid;
  RETURN mid;
END $$;

-- ---------- New-message trigger (replaces the first version) ----------
-- Imported history keeps its own time and never notifies; the chat's "last message" only moves forward.
CREATE OR REPLACE FUNCTION public.app_after_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.app_conversations%ROWTYPE;
  sender_name text;
BEGIN
  SELECT * INTO c FROM public.app_conversations WHERE id = NEW.conversation_id;
  UPDATE public.app_conversations
     SET last_message_at = NEW.created_at, last_message_preview = left(NEW.body, 140)
   WHERE id = NEW.conversation_id AND (last_message_at IS NULL OR last_message_at <= NEW.created_at);
  IF NEW.sender_id IS NOT NULL THEN
    UPDATE public.app_conversation_members SET last_read_at = greatest(last_read_at, NEW.created_at)
     WHERE conversation_id = NEW.conversation_id AND user_id = NEW.sender_id;
  END IF;

  IF NEW.source NOT IN ('app','system') THEN RETURN NEW; END IF;

  IF NEW.sender_id IS NULL OR public.is_staff(NEW.sender_id) THEN
    sender_name := coalesce(NEW.author_label, CASE WHEN c.desk IS NOT NULL THEN public.app_desk_label(c.desk) ELSE 'Tech Faculty' END);
  ELSE
    SELECT coalesce(nullif(p.name, ''), 'New message') INTO sender_name FROM public.profiles p WHERE p.id = NEW.sender_id;
  END IF;

  IF c.kind IN ('direct','support','submission') THEN
    INSERT INTO public.app_notifications (user_id, kind, title, body, link)
    SELECT m.user_id, 'message', coalesce(sender_name, 'New message'), left(NEW.body, 200), '/chat/' || NEW.conversation_id
      FROM public.app_conversation_members m
     WHERE m.conversation_id = NEW.conversation_id AND m.user_id IS DISTINCT FROM NEW.sender_id AND NOT m.muted;
  END IF;
  RETURN NEW;
END $$;

-- ---------- RPCs for members ----------
-- Open (or create) my chat with one desk.
CREATE OR REPLACE FUNCTION public.app_open_desk(p_desk text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF NOT (p_desk = ANY (public.app_desks_for(auth.uid())) OR public.is_staff(auth.uid())) THEN
    RAISE EXCEPTION 'This desk is not open for your account';
  END IF;
  RETURN public.app_ensure_desk(auth.uid(), p_desk);
END $$;

-- Kept for older app builds: the support desk.
CREATE OR REPLACE FUNCTION public.app_open_support()
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT public.app_open_desk('support')
$$;

-- Make sure all my desks exist (called when the app opens). Returns how many desks I have.
CREATE OR REPLACE FUNCTION public.app_open_my_desks()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d text; n integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  FOREACH d IN ARRAY public.app_desks_for(auth.uid()) LOOP
    PERFORM public.app_ensure_desk(auth.uid(), d);
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;

-- My chats. Members see their desks by desk name; staff see "HR: Ada" and only desk chats that have messages.
DROP FUNCTION IF EXISTS public.app_my_conversations();
CREATE FUNCTION public.app_my_conversations()
RETURNS TABLE (id uuid, kind text, title text, description text, audience text, staff_only_posting boolean,
               last_message_at timestamptz, last_message_preview text, unread integer, muted boolean, can_post boolean,
               desk text, claim_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind,
    CASE
      WHEN c.kind = 'support' AND c.owner_user_id = auth.uid() THEN public.app_desk_label(c.desk)
      WHEN c.kind = 'support' THEN replace(public.app_desk_label(c.desk), 'Tech Faculty ', '') || ': '
           || coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'member')
      WHEN c.kind = 'submission' AND c.owner_user_id <> auth.uid() THEN coalesce(c.title, 'Review') || ' ('
           || coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'talent') || ')'
      WHEN c.kind = 'direct' THEN coalesce(c.title, (
        SELECT coalesce(nullif(p.name, ''), 'Member')
          FROM public.app_conversation_members o LEFT JOIN public.profiles p ON p.id = o.user_id
         WHERE o.conversation_id = c.id AND o.user_id <> auth.uid() LIMIT 1))
      ELSE c.title END,
    c.description, c.audience, c.staff_only_posting, c.last_message_at, c.last_message_preview,
    (SELECT count(*)::int FROM public.app_messages m
      WHERE m.conversation_id = c.id AND m.deleted_at IS NULL AND m.hidden_at IS NULL
        AND m.sender_id IS DISTINCT FROM auth.uid()
        AND m.created_at > coalesce(me.last_read_at, '-infinity')),
    coalesce(me.muted, false),
    public.app_can_post(c.id),
    c.desk, c.claim_id
  FROM public.app_conversations c
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL
         OR (public.is_staff(auth.uid()) AND c.kind IN ('support','submission') AND c.last_message_at IS NOT NULL))
  ORDER BY c.last_message_at DESC NULLS LAST, c.created_at DESC
$$;

-- Messages in a chat. Desk messages show the desk name; imported ones say where they came from.
DROP FUNCTION IF EXISTS public.app_chat_messages(uuid, timestamptz, integer);
CREATE FUNCTION public.app_chat_messages(p_conv uuid, p_before timestamptz DEFAULT NULL, p_limit integer DEFAULT 50)
RETURNS TABLE (id uuid, sender_id uuid, sender_name text, sender_is_staff boolean, body text, reply_to uuid,
               created_at timestamptz, edited_at timestamptz, deleted boolean, hidden boolean, source text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE staff boolean := public.is_staff(auth.uid()); d text;
BEGIN
  IF NOT (staff OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT desk INTO d FROM public.app_conversations WHERE app_conversations.id = p_conv;
  RETURN QUERY
  SELECT m.id, m.sender_id,
         CASE WHEN m.author_label IS NOT NULL THEN m.author_label
              WHEN m.sender_id IS NULL THEN coalesce(public.app_desk_label(d), 'Tech Faculty')
              ELSE coalesce(nullif(p.name, ''), 'Member') END,
         m.sender_id IS NULL OR public.is_staff(m.sender_id),
         CASE WHEN m.hidden_at IS NOT NULL AND NOT staff AND m.sender_id IS DISTINCT FROM auth.uid() THEN '' ELSE m.body END,
         m.reply_to, m.created_at, m.edited_at, m.deleted_at IS NOT NULL, m.hidden_at IS NOT NULL, m.source
    FROM public.app_messages m LEFT JOIN public.profiles p ON p.id = m.sender_id
   WHERE m.conversation_id = p_conv
     AND (p_before IS NULL OR m.created_at < p_before)
     AND (staff OR m.hidden_at IS NULL OR m.sender_id = auth.uid())
     AND NOT EXISTS (SELECT 1 FROM public.app_user_blocks b WHERE b.blocker_id = auth.uid() AND b.blocked_id = m.sender_id)
   ORDER BY m.created_at DESC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$;

-- Data consent: my choice, and my settings now include it.
CREATE OR REPLACE FUNCTION public.app_set_data_consent(p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO public.app_data_consent (user_id, ai_research, decided_at) VALUES (auth.uid(), coalesce(p_on, false), now())
  ON CONFLICT (user_id) DO UPDATE SET ai_research = EXCLUDED.ai_research, decided_at = now();
END $$;

CREATE OR REPLACE FUNCTION public.app_my_settings()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'rules_accepted', EXISTS (SELECT 1 FROM public.app_rules_accepted WHERE user_id = auth.uid()),
    'member_chats_enabled', coalesce((SELECT (value)::text::boolean FROM public.app_settings WHERE key = 'member_chats_enabled'), false),
    'muted', public.app_is_banned(auth.uid()),
    'data_consent', (SELECT ai_research FROM public.app_data_consent WHERE user_id = auth.uid()),
    'desks', to_jsonb(public.app_desks_for(auth.uid())))
$$;

-- ---------- RPCs for staff ----------
-- Link or unlink a staff member to a desk; linking adds them to that desk's existing chats.
CREATE OR REPLACE FUNCTION public.app_set_staff_desk(p_user uuid, p_desk text, p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Admins only'; END IF;
  IF NOT public.is_staff(p_user) THEN RAISE EXCEPTION 'That person is not on the team'; END IF;
  IF p_on THEN
    INSERT INTO public.app_staff_desks (desk, user_id) VALUES (p_desk, p_user) ON CONFLICT DO NOTHING;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
    SELECT c.id, p_user, 'moderator' FROM public.app_conversations c
     WHERE (c.kind = 'support' AND c.desk = p_desk) OR (p_desk = 'hr' AND c.kind = 'submission')
    ON CONFLICT (conversation_id, user_id) DO UPDATE SET role = 'moderator';
  ELSE
    DELETE FROM public.app_staff_desks WHERE desk = p_desk AND user_id = p_user;
  END IF;
END $$;

-- Staff: the desks and who answers them.
CREATE OR REPLACE FUNCTION public.app_staff_desk_list()
RETURNS TABLE (desk text, user_id uuid, name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.desk, s.user_id, coalesce(nullif(p.name, ''), 'Team member')
    FROM public.app_staff_desks s LEFT JOIN public.profiles p ON p.id = s.user_id
   WHERE public.is_staff(auth.uid())
   ORDER BY s.desk, 3
$$;

-- Staff: open a member's desk chat (to message any tasker from the right desk).
CREATE OR REPLACE FUNCTION public.app_staff_open_desk(p_user uuid, p_desk text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  cid := public.app_ensure_desk(p_user, p_desk);
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role) VALUES (cid, auth.uid(), 'moderator')
  ON CONFLICT (conversation_id, user_id) DO UPDATE SET role = 'moderator';
  RETURN cid;
END $$;

-- Staff: import our own past conversations with members, in batches of up to 500 rows.
-- Each row: {"email" | "user_id" | "slack_user_id", "desk", "source", "ref", "at", "from_us", "label", "body"}.
-- source is slack, whatsapp, website, email or summary; ref makes a row safe to send twice.
-- Rows for people without an account are skipped and counted. Nothing here notifies anyone.
CREATE OR REPLACE FUNCTION public.app_import_history(p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; u uuid; d text; cid uuid; added int := 0; skipped int := 0; dup int := 0; mid uuid;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 500 THEN RAISE EXCEPTION 'Send an array of at most 500 rows'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    u := NULL;
    IF r ? 'user_id' THEN u := (r->>'user_id')::uuid; END IF;
    IF u IS NULL AND coalesce(r->>'email', '') <> '' THEN
      SELECT id INTO u FROM public.profiles WHERE lower(email) = lower(trim(r->>'email')) LIMIT 1;
      IF u IS NULL THEN SELECT user_id INTO u FROM public.talent_profiles WHERE lower(email) = lower(trim(r->>'email')) AND user_id IS NOT NULL LIMIT 1; END IF;
    END IF;
    IF u IS NULL AND coalesce(r->>'slack_user_id', '') <> '' THEN
      SELECT id INTO u FROM public.profiles WHERE slack_user_id = r->>'slack_user_id' LIMIT 1;
    END IF;
    d := coalesce(r->>'desk', 'support');
    IF u IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = u) OR d NOT IN ('support','hr','accounts','gm')
       OR coalesce(r->>'source', '') NOT IN ('slack','whatsapp','website','email','summary')
       OR coalesce(trim(r->>'body'), '') = '' OR coalesce(r->>'ref', '') = '' THEN
      skipped := skipped + 1; CONTINUE;
    END IF;
    cid := public.app_ensure_desk(u, d);
    mid := public.app_post_system(cid, r->>'body', r->>'ref', r->>'source',
             CASE WHEN coalesce((r->>'from_us')::boolean, true) THEN coalesce(r->>'label', public.app_desk_label(d)) ELSE NULL END,
             coalesce((r->>'at')::timestamptz, now()),
             CASE WHEN coalesce((r->>'from_us')::boolean, true) THEN NULL ELSE u END);
    IF mid IS NULL THEN dup := dup + 1; ELSE added := added + 1; END IF;
  END LOOP;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, subject, details)
  VALUES (auth.email(), 'app_import_history', 'app_messages', 'History import batch',
          jsonb_build_object('added', added, 'skipped', skipped, 'duplicates', dup));
  RETURN jsonb_build_object('added', added, 'skipped', skipped, 'duplicates', dup);
END $$;

-- ---------- Automatic desk messages ----------
-- Task work: every step of a claim posts in its review thread.
CREATE OR REPLACE FUNCTION public.app_on_claim_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; msg text; ref text;
BEGIN
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status
       AND NEW.ai_status IS NOT DISTINCT FROM OLD.ai_status AND NEW.submit_count IS NOT DISTINCT FROM OLD.submit_count THEN
      RETURN NEW;
    END IF;
    IF NEW.status = 'submitted' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'submitted' OR NEW.submit_count IS DISTINCT FROM OLD.submit_count) THEN
      msg := 'We got your work for "' || NEW.task_title || '". We check it and reply in this chat.'
             || CASE WHEN NEW.proof_url IS NOT NULL THEN E'\nLink: ' || NEW.proof_url ELSE '' END;
      ref := 'claim:' || NEW.id || ':submitted:' || coalesce(NEW.submit_count, 0);
    ELSIF NEW.status = 'claimed' AND TG_OP = 'UPDATE' AND OLD.status = 'submitted' THEN
      msg := 'Your work for "' || NEW.task_title || '" needs a few changes before we can approve it.'
             || CASE WHEN coalesce(NEW.ai_feedback, '') <> '' THEN E'\n\n' || NEW.ai_feedback ELSE '' END
             || E'\n\nMake the changes and send it again from the task. Ask here if anything is unclear.';
      ref := 'claim:' || NEW.id || ':changes:' || coalesce(NEW.submit_count, 0);
    ELSIF NEW.status = 'approved' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'approved') THEN
      msg := 'Approved: "' || NEW.task_title || '". Well done.'
             || CASE WHEN NEW.is_entry THEN ' Paid tasks are now open for you.' ELSE ' Your pay shows under Earnings.' END;
      ref := 'claim:' || NEW.id || ':approved';
    ELSIF NEW.status = 'paid' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'paid') THEN
      msg := 'Paid: "' || NEW.task_title || '". Thank you for the good work.';
      ref := 'claim:' || NEW.id || ':paid';
    ELSIF TG_OP = 'UPDATE' AND NEW.status = 'submitted' AND NEW.ai_status = 'done' AND OLD.ai_status IS DISTINCT FROM 'done'
          AND coalesce(NEW.ai_feedback, '') <> '' THEN
      msg := 'First check done. A reviewer will confirm it soon.' || E'\n\n' || NEW.ai_feedback;
      ref := 'claim:' || NEW.id || ':check:' || coalesce(NEW.submit_count, 0);
    END IF;
    IF msg IS NOT NULL THEN
      cid := public.app_ensure_claim_chat(NEW.id);
      PERFORM public.app_post_system(cid, msg, ref, 'system', 'Tech Faculty HR');
    END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_on_claim_change: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_on_claim_change ON public.task_claims;
CREATE TRIGGER app_on_claim_change AFTER INSERT OR UPDATE ON public.task_claims
  FOR EACH ROW EXECUTE FUNCTION public.app_on_claim_change();

-- Pay: new and changed payout rows post in the Accounts desk.
CREATE OR REPLACE FUNCTION public.app_on_payout_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid; cid uuid; msg text; amt text;
BEGIN
  BEGIN
    IF TG_OP = 'UPDATE' AND NEW.status IS NOT DISTINCT FROM OLD.status THEN RETURN NEW; END IF;
    SELECT user_id INTO u FROM public.talent_profiles WHERE id = NEW.talent_profile_id;
    IF u IS NULL THEN RETURN NEW; END IF;
    amt := CASE WHEN NEW.currency = 'NGN' THEN '₦' ELSE NEW.currency || ' ' END || to_char(NEW.amount, 'FM999,999,999,990');
    msg := CASE NEW.status
      WHEN 'pending' THEN 'Payment request logged: ' || amt || ' for "' || NEW.task || '". It is waiting for approval.'
      WHEN 'approved' THEN 'Payment approved: ' || amt || ' for "' || NEW.task || '". HQ pays approved work weekly.'
      WHEN 'paid' THEN 'Paid: ' || amt || ' for "' || NEW.task || '". Thank you.'
    END;
    IF msg IS NOT NULL THEN
      cid := public.app_ensure_desk(u, 'accounts');
      PERFORM public.app_post_system(cid, msg, 'payout:' || NEW.id || ':' || NEW.status, 'system', 'Tech Faculty Accounts');
    END IF;
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_on_payout_change: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_on_payout_change ON public.talent_payouts;
CREATE TRIGGER app_on_payout_change AFTER INSERT OR UPDATE ON public.talent_payouts
  FOR EACH ROW EXECUTE FUNCTION public.app_on_payout_change();

-- Weekly work check: Monday 10:00 Lagos, HR asks talents who use the app what they worked on.
CREATE OR REPLACE FUNCTION public.app_weekly_work_check()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE u uuid; n integer := 0; wk text := to_char(now() AT TIME ZONE 'Africa/Lagos', 'IYYY-IW');
BEGIN
  FOR u IN
    SELECT DISTINCT tp.user_id FROM public.talent_profiles tp
     WHERE tp.user_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.user_id = tp.user_id)
       AND NOT public.is_staff(tp.user_id)
  LOOP
    IF public.app_post_system(public.app_ensure_desk(u, 'hr'),
         'Weekly check-in: what did you work on this week, and which tools or apps did you use? A few lines is enough. It helps us match you to the right paid tasks.',
         'weekly:' || wk, 'system', 'Tech Faculty HR') IS NOT NULL THEN
      n := n + 1;
    END IF;
  END LOOP;
  RETURN n;
END $$;

SELECT cron.unschedule('app-weekly-work-check') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'app-weekly-work-check');
SELECT cron.schedule('app-weekly-work-check', '0 9 * * 1', $$ SELECT public.app_weekly_work_check(); $$);

-- ---------- Grants ----------
REVOKE ALL ON FUNCTION public.app_desks_for(uuid), public.app_ensure_desk(uuid, text), public.app_ensure_claim_chat(uuid),
  public.app_post_system(uuid, text, text, text, text, timestamptz, uuid), public.app_on_claim_change(),
  public.app_on_payout_change(), public.app_weekly_work_check() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.app_open_desk(text), public.app_open_support(), public.app_open_my_desks(),
  public.app_my_conversations(), public.app_chat_messages(uuid, timestamptz, integer), public.app_set_data_consent(boolean),
  public.app_my_settings(), public.app_set_staff_desk(uuid, text, boolean), public.app_staff_desk_list(),
  public.app_staff_open_desk(uuid, text), public.app_import_history(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_open_desk(text), public.app_open_support(), public.app_open_my_desks(),
  public.app_my_conversations(), public.app_chat_messages(uuid, timestamptz, integer), public.app_set_data_consent(boolean),
  public.app_my_settings(), public.app_set_staff_desk(uuid, text, boolean), public.app_staff_desk_list(),
  public.app_staff_open_desk(uuid, text), public.app_import_history(jsonb) TO authenticated;

-- ---------- One-off history backfill from records already in the database ----------
-- WhatsApp Business messages (matched to members by phone) go to the Support desk; task claims go to their
-- review threads; payouts go to the Accounts desk. Every row keeps its original time and is never posted twice,
-- so this can run in batches until it returns 0. Staff or the database owner only; it notifies nobody.
CREATE OR REPLACE FUNCTION public.app_phone_key(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10), '')
$$;

CREATE OR REPLACE FUNCTION public.app_backfill_history(p_limit integer DEFAULT 2000)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; u uuid; cid uuid; wa int := 0; cl int := 0; po int := 0; lim int := least(greatest(coalesce(p_limit, 2000), 1), 5000);
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Staff only'; END IF;

  -- WhatsApp Business
  IF to_regclass('public.whatsapp_messages') IS NOT NULL THEN
    FOR r IN EXECUTE format($q$
      SELECT w.id, w.body, w.direction, coalesce(w.sent_at, w.created_at) AS at, k.user_id
        FROM public.whatsapp_messages w
        JOIN LATERAL (
          SELECT x.user_id FROM (
            SELECT tp.user_id, 1 AS o FROM public.talent_profiles tp
             WHERE tp.user_id IS NOT NULL AND public.app_phone_key(w.contact_phone) IN (public.app_phone_key(tp.phone), public.app_phone_key(tp.whatsapp))
            UNION ALL
            SELECT p.id, 2 FROM public.profiles p WHERE public.app_phone_key(p.phone) = public.app_phone_key(w.contact_phone)
          ) x ORDER BY x.o LIMIT 1) k ON true
       WHERE coalesce(trim(w.body), '') <> '' AND w.status IS DISTINCT FROM 'failed'
         AND NOT EXISTS (SELECT 1 FROM public.app_messages m WHERE m.source = 'whatsapp' AND m.source_ref = 'wa:' || w.id)
       ORDER BY w.created_at LIMIT %s $q$, lim)
    LOOP
      cid := public.app_ensure_desk(r.user_id, 'support');
      IF public.app_post_system(cid, r.body, 'wa:' || r.id, 'whatsapp',
           CASE WHEN r.direction = 'outbound' THEN 'Tech Faculty (WhatsApp)' END, r.at,
           CASE WHEN r.direction = 'outbound' THEN NULL ELSE r.user_id END) IS NOT NULL THEN wa := wa + 1; END IF;
    END LOOP;
  END IF;

  -- Task claims: one summary line per claim at its last change.
  FOR r IN
    SELECT c.* FROM public.task_claims c JOIN public.talent_profiles tp ON tp.id = c.talent_profile_id
     WHERE tp.user_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.app_conversations x JOIN public.app_messages m ON m.conversation_id = x.id
                        WHERE x.kind = 'submission' AND x.claim_id = c.id AND m.source = 'website')
     ORDER BY c.claimed_at LIMIT lim
  LOOP
    cid := public.app_ensure_claim_chat(r.id);
    IF public.app_post_system(cid,
         'From your dashboard: you took "' || r.task_title || '" on ' || to_char(r.claimed_at AT TIME ZONE 'Africa/Lagos', 'DD Mon YYYY') || '.'
         || CASE r.status WHEN 'submitted' THEN ' Your work is in and waiting for review.'
                          WHEN 'approved' THEN ' It was approved.'
                          WHEN 'paid' THEN ' It was approved and paid.'
                          WHEN 'released' THEN ' It was released back to the task board.'
                          ELSE ' It is still open for you to do and submit.' END
         || CASE WHEN r.proof_url IS NOT NULL THEN E'\nYour link: ' || r.proof_url ELSE '' END,
         'hist:claim:' || r.id, 'website', 'Tech Faculty HR', coalesce(r.status_at, r.claimed_at)) IS NOT NULL THEN cl := cl + 1; END IF;
  END LOOP;

  -- Payouts
  FOR r IN
    SELECT t.*, tp.user_id FROM public.talent_payouts t JOIN public.talent_profiles tp ON tp.id = t.talent_profile_id
     WHERE tp.user_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM public.app_messages m WHERE m.source = 'website' AND m.source_ref = 'hist:payout:' || t.id)
     ORDER BY t.payout_date NULLS LAST LIMIT lim
  LOOP
    cid := public.app_ensure_desk(r.user_id, 'accounts');
    IF public.app_post_system(cid,
         CASE r.status WHEN 'paid' THEN 'Paid' WHEN 'approved' THEN 'Approved' ELSE 'Requested' END || ': '
         || CASE WHEN r.currency = 'NGN' THEN '₦' ELSE r.currency || ' ' END || to_char(r.amount, 'FM999,999,999,990')
         || ' for "' || r.task || '"' || CASE WHEN r.source_ref IS NOT NULL THEN ' (' || r.source_ref || ')' ELSE '' END || '.',
         'hist:payout:' || r.id, 'website', 'Tech Faculty Accounts',
         coalesce(r.payout_date::timestamptz + interval '12 hours', now())) IS NOT NULL THEN po := po + 1; END IF;
  END LOOP;

  RETURN jsonb_build_object('whatsapp', wa, 'claims', cl, 'payouts', po, 'total', wa + cl + po);
END $$;
REVOKE ALL ON FUNCTION public.app_phone_key(text), public.app_backfill_history(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_backfill_history(integer) TO authenticated;
