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