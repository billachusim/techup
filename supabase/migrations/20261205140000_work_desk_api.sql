-- TF Work desk API (Bill, 4 Dec 2026): lets HR, GM and the other desks read and post in TF Work the way
-- they used Slack's API. One key per desk; only a hash is stored. Keys are made and revoked by admins in
-- Workspace settings > Desk API keys. Every call is logged. Server (service role) only.

CREATE TABLE IF NOT EXISTS public.app_work_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL CHECK (char_length(label) BETWEEN 2 AND 60),
  key_hash text NOT NULL UNIQUE,
  key_hint text NOT NULL,
  sender_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
ALTER TABLE public.app_work_api_keys ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_work_api_keys FROM anon, authenticated;

CREATE TABLE IF NOT EXISTS public.app_work_api_audit (
  id bigserial PRIMARY KEY,
  key_id uuid REFERENCES public.app_work_api_keys(id) ON DELETE CASCADE,
  method text NOT NULL,
  endpoint text NOT NULL,
  status integer NOT NULL,
  detail jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS app_work_api_audit_key_time ON public.app_work_api_audit (key_id, created_at DESC);
ALTER TABLE public.app_work_api_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_work_api_audit FROM anon, authenticated;

-- A person's account and name by the email they sign in with.
CREATE OR REPLACE FUNCTION public.app_work_api_find_user(p_email text)
RETURNS TABLE (user_id uuid, name text, email text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT u.id, coalesce(nullif(p.name, ''), split_part(u.email, '@', 1)), u.email::text
    FROM auth.users u LEFT JOIN public.profiles p ON p.id = u.id
   WHERE lower(u.email) = lower(trim(p_email))
   LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.app_work_api_find_user(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_work_api_find_user(text) TO service_role;

-- The one-to-one chat between the desk's account and a person, created if needed.
CREATE OR REPLACE FUNCTION public.app_work_api_direct(p_sender uuid, p_user uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF p_sender IS NULL OR p_user IS NULL OR p_sender = p_user THEN RAISE EXCEPTION 'Pick someone else'; END IF;
  SELECT c.id INTO cid FROM public.app_conversations c
   WHERE c.kind = 'direct'
     AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = p_sender)
     AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = p_user)
     AND (SELECT count(*) FROM public.app_conversation_members x WHERE x.conversation_id = c.id) = 2
   ORDER BY c.last_message_at DESC NULLS LAST
   LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, created_by, is_private) VALUES ('direct', p_sender, true) RETURNING id INTO cid;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
    VALUES (cid, p_sender, 'moderator', now()),
           (cid, p_user, CASE WHEN public.is_staff(p_user) THEN 'moderator' ELSE 'member' END, now());
  END IF;
  RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.app_work_api_direct(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_work_api_direct(uuid, uuid) TO service_role;
