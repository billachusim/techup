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