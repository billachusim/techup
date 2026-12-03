-- One-off history import without a staff login (expires 21 Dec 2026).
-- Same rules as app_import_history, but the caller proves itself with a secret token.
-- Only the token's SHA-256 hash is stored here; the token itself is kept offline by the team.
-- Used to load the Slack chat summaries (one per talent per desk) into the app's team chats.
CREATE OR REPLACE FUNCTION public.app_import_history_token(p_token text, p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; u uuid; d text; cid uuid; added int := 0; skipped int := 0; dup int := 0; mid uuid;
BEGIN
  IF now() > timestamptz '2026-12-21 23:59:59+01'
     OR encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex') <> '9481c1ff4a38a709784304ef851ce592cafba1f5ebc40056cc89ca8754ba5d8c' THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 500 THEN RAISE EXCEPTION 'Send an array of at most 500 rows'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    u := NULL;
    IF coalesce(r->>'email', '') <> '' THEN
      SELECT id INTO u FROM public.profiles WHERE lower(email) = lower(trim(r->>'email')) LIMIT 1;
      IF u IS NULL THEN SELECT user_id INTO u FROM public.talent_profiles WHERE lower(email) = lower(trim(r->>'email')) AND user_id IS NOT NULL LIMIT 1; END IF;
    END IF;
    IF u IS NULL AND coalesce(r->>'slack_user_id', '') <> '' THEN
      SELECT id INTO u FROM public.profiles WHERE slack_user_id = r->>'slack_user_id' LIMIT 1;
    END IF;
    d := coalesce(r->>'desk', 'support');
    IF u IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = u) OR d NOT IN ('support','hr','accounts','gm','claire')
       OR coalesce(r->>'source', '') NOT IN ('slack','whatsapp','website','email','summary')
       OR coalesce(trim(r->>'body'), '') = '' OR coalesce(r->>'ref', '') = '' THEN
      skipped := skipped + 1; CONTINUE;
    END IF;
    cid := public.app_ensure_desk(u, d);
    mid := public.app_post_system(cid, r->>'body', r->>'ref', r->>'source',
             coalesce(r->>'label', public.app_desk_label(d)), coalesce((r->>'at')::timestamptz, now()), NULL);
    IF mid IS NULL THEN dup := dup + 1; ELSE added := added + 1; END IF;
  END LOOP;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, subject, details)
  VALUES ('import-token', 'app_import_history', 'app_messages', 'History import batch (token)',
          jsonb_build_object('added', added, 'skipped', skipped, 'duplicates', dup));
  RETURN jsonb_build_object('added', added, 'skipped', skipped, 'duplicates', dup);
END $$;
REVOKE ALL ON FUNCTION public.app_import_history_token(text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.app_import_history_token(text, jsonb) TO anon, authenticated;

-- ---------- Team routines answer in the app (Bill, 4 Dec 2026) ----------
-- Our HR / Accounts / GM / support routines read waiting desk chats and answer as the desk, with a
-- revocable token (hash only here). Delete the row in app_api_tokens to switch a token off.
CREATE TABLE IF NOT EXISTS public.app_api_tokens (
  name text PRIMARY KEY,
  token_hash text NOT NULL,
  desks text[] NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_api_tokens ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app api tokens staff" ON public.app_api_tokens;
CREATE POLICY "app api tokens staff" ON public.app_api_tokens FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
GRANT ALL ON public.app_api_tokens TO service_role;
INSERT INTO public.app_api_tokens (name, token_hash, desks, expires_at)
VALUES ('desk-routines', '716aa1febcdda6c9e7ccb2190ed2894218587268b4333e684b5e15279dc957e7',
        ARRAY['support','hr','accounts','gm','claire'], timestamptz '2027-06-30 23:59:59+01')
ON CONFLICT (name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.app_token_desks(p_token text)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT desks FROM public.app_api_tokens
   WHERE token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex') AND expires_at > now()
   LIMIT 1
$$;

-- Desk and submission chats whose last message is from the member (so they are waiting for us),
-- oldest wait first, each with its last 15 messages.
CREATE OR REPLACE FUNCTION public.app_desk_inbox_token(p_token text, p_desks text[] DEFAULT NULL, p_limit integer DEFAULT 30)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE allowed text[] := public.app_token_desks(p_token); out jsonb;
BEGIN
  IF allowed IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT coalesce(jsonb_agg(x ORDER BY x->>'waiting_since'), '[]'::jsonb) INTO out FROM (
    SELECT jsonb_build_object(
      'conversation_id', c.id,
      'desk', coalesce(c.desk, 'hr'),
      'kind', c.kind,
      'claim_id', c.claim_id,
      'member', jsonb_build_object('user_id', c.owner_user_id, 'name', p.name, 'email', p.email),
      'waiting_since', lm.created_at,
      'messages', (SELECT jsonb_agg(jsonb_build_object('at', m.created_at,
                     'from', CASE WHEN m.sender_id = c.owner_user_id THEN 'member' ELSE coalesce(m.author_label, 'Tech Faculty') END,
                     'source', m.source, 'body', m.body) ORDER BY m.created_at)
                   FROM (SELECT * FROM public.app_messages m2 WHERE m2.conversation_id = c.id AND m2.deleted_at IS NULL
                          ORDER BY m2.created_at DESC LIMIT 15) m)
    ) AS x
    FROM public.app_conversations c
    JOIN LATERAL (SELECT m.sender_id, m.created_at FROM public.app_messages m
                   WHERE m.conversation_id = c.id AND m.deleted_at IS NULL ORDER BY m.created_at DESC LIMIT 1) lm ON true
    LEFT JOIN public.profiles p ON p.id = c.owner_user_id
    WHERE c.kind IN ('support','submission')
      AND coalesce(c.desk, 'hr') = ANY (allowed)
      AND (p_desks IS NULL OR coalesce(c.desk, 'hr') = ANY (p_desks))
      AND lm.sender_id IS NOT NULL AND NOT public.is_staff(lm.sender_id)
    ORDER BY lm.created_at
    LIMIT least(greatest(coalesce(p_limit, 30), 1), 100)
  ) q;
  RETURN out;
END $$;

-- Answer a desk or submission chat as the desk (the member gets the usual push notification).
CREATE OR REPLACE FUNCTION public.app_desk_reply_token(p_token text, p_conv uuid, p_body text, p_label text DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE allowed text[] := public.app_token_desks(p_token); c public.app_conversations%ROWTYPE; mid uuid;
BEGIN
  IF allowed IS NULL THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT * INTO c FROM public.app_conversations WHERE id = p_conv;
  IF c.id IS NULL OR c.kind NOT IN ('support','submission') OR NOT (coalesce(c.desk, 'hr') = ANY (allowed)) THEN
    RAISE EXCEPTION 'Unknown chat';
  END IF;
  IF coalesce(trim(p_body), '') = '' THEN RAISE EXCEPTION 'Empty message'; END IF;
  mid := public.app_post_system(p_conv, p_body, NULL, 'system',
           coalesce(nullif(trim(p_label), ''), public.app_desk_label(coalesce(c.desk, 'hr'))));
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, subject, details)
  VALUES ('desk-routines', 'app_desk_reply', 'app_messages', 'Routine reply', jsonb_build_object('conversation_id', p_conv, 'message_id', mid));
  RETURN mid;
END $$;

-- ---------- "Your week with us" from Accounts, Friday 18:00 Lagos ----------
-- Only for talents who use the app and had approved or paid work in the last 7 days.
CREATE OR REPLACE FUNCTION public.app_weekly_pay_note()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; n integer := 0; wk text := to_char(now() AT TIME ZONE 'Africa/Lagos', 'IYYY-IW'); msg text;
BEGIN
  FOR r IN
    SELECT tp.user_id,
      (SELECT count(*) FROM public.task_claims tc WHERE tc.talent_profile_id = tp.id
          AND tc.status IN ('approved','paid') AND tc.status_at > now() - interval '7 days') AS approved_tasks,
      (SELECT coalesce(sum(amount), 0) FROM public.talent_payouts po WHERE po.talent_profile_id = tp.id
          AND po.currency = 'NGN' AND po.status = 'approved') AS waiting,
      (SELECT coalesce(sum(amount), 0) FROM public.talent_payouts po WHERE po.talent_profile_id = tp.id
          AND po.currency = 'NGN' AND po.status = 'paid' AND po.payout_date > (now() AT TIME ZONE 'Africa/Lagos')::date - 7) AS paid
    FROM public.talent_profiles tp
    WHERE tp.user_id IS NOT NULL AND NOT public.is_staff(tp.user_id)
      AND EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.user_id = tp.user_id)
  LOOP
    CONTINUE WHEN r.approved_tasks = 0 AND r.waiting = 0 AND r.paid = 0;
    msg := 'Your week with us:' || E'\n\n'
        || 'Tasks approved this week: ' || r.approved_tasks || E'\n'
        || 'Paid this week: ₦' || to_char(r.paid, 'FM999,999,999,990') || E'\n'
        || 'Approved and waiting for the next pay day: ₦' || to_char(r.waiting, 'FM999,999,999,990') || E'\n\n'
        || 'We pay approved work on Fridays. If anything here looks wrong, reply in this chat.';
    IF public.app_post_system(public.app_ensure_desk(r.user_id, 'accounts'), msg, 'weekly-pay:' || wk, 'system', 'Tech Faculty Accounts') IS NOT NULL THEN
      n := n + 1;
    END IF;
  END LOOP;
  RETURN n;
END $$;
SELECT cron.unschedule('app-weekly-pay-note') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'app-weekly-pay-note');
SELECT cron.schedule('app-weekly-pay-note', '0 17 * * 5', $$ SELECT public.app_weekly_pay_note(); $$);

REVOKE ALL ON FUNCTION public.app_token_desks(text), public.app_weekly_pay_note() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.app_desk_inbox_token(text, text[], integer), public.app_desk_reply_token(text, uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.app_desk_inbox_token(text, text[], integer), public.app_desk_reply_token(text, uuid, text, text) TO anon, authenticated;
