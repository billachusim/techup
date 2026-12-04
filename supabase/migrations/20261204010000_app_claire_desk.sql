-- Tech Faculty app: Miss Claire desk for students and visitors (Bill, 4 Dec 2026).
-- Miss Claire is the student admin. Students, and anyone not yet a talent or a business, get a chat
-- with her desk for classes, courses, enrolment and certificates. The app has no WhatsApp.

ALTER TABLE public.app_conversations DROP CONSTRAINT IF EXISTS app_conversations_desk_check;
ALTER TABLE public.app_conversations ADD CONSTRAINT app_conversations_desk_check
  CHECK (desk IS NULL OR desk IN ('support','hr','accounts','gm','claire'));
ALTER TABLE public.app_staff_desks DROP CONSTRAINT IF EXISTS app_staff_desks_desk_check;
ALTER TABLE public.app_staff_desks ADD CONSTRAINT app_staff_desks_desk_check
  CHECK (desk IN ('support','hr','accounts','gm','claire'));

CREATE OR REPLACE FUNCTION public.app_desk_label(p_desk text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_desk WHEN 'hr' THEN 'Tech Faculty HR' WHEN 'accounts' THEN 'Tech Faculty Accounts'
                     WHEN 'gm' THEN 'Tech Faculty GM' WHEN 'claire' THEN 'Miss Claire, student admin'
                     ELSE 'Tech Faculty support' END
$$;

CREATE OR REPLACE FUNCTION public.app_desks_for(p_user uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT array_remove(ARRAY[
    'support',
    CASE WHEN 'students' = ANY (a) OR NOT ('talents' = ANY (a) OR 'businesses' = ANY (a)) THEN 'claire' END,
    CASE WHEN 'talents' = ANY (a) THEN 'hr' END,
    CASE WHEN 'talents' = ANY (a) OR 'businesses' = ANY (a) THEN 'accounts' END,
    CASE WHEN 'businesses' = ANY (a) THEN 'gm' END
  ], NULL)
  FROM (SELECT coalesce(public.app_user_audiences(p_user), ARRAY[]::text[]) AS a) x
$$;


CREATE OR REPLACE FUNCTION public.app_ensure_desk(p_user uuid, p_desk text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF p_desk NOT IN ('support','hr','accounts','gm','claire') THEN RAISE EXCEPTION 'Unknown desk'; END IF;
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
    IF u IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = u) OR d NOT IN ('support','hr','accounts','gm','claire')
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
