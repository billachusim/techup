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

CREATE OR REPLACE FUNCTION public.app_staff_desk_list()
RETURNS TABLE (desk text, user_id uuid, name text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.desk, s.user_id, coalesce(nullif(p.name, ''), 'Team member')
    FROM public.app_staff_desks s LEFT JOIN public.profiles p ON p.id = s.user_id
   WHERE public.is_staff(auth.uid())
   ORDER BY s.desk, 3
$$;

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