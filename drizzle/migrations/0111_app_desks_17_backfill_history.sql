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