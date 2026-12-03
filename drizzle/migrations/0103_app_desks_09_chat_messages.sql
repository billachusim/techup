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