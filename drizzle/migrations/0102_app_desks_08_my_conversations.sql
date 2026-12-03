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