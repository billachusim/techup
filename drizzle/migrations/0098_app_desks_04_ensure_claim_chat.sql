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