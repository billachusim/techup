CREATE OR REPLACE FUNCTION public.app_after_message()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  c public.app_conversations%ROWTYPE;
  sender_name text;
BEGIN
  SELECT * INTO c FROM public.app_conversations WHERE id = NEW.conversation_id;
  UPDATE public.app_conversations
     SET last_message_at = NEW.created_at, last_message_preview = left(NEW.body, 140)
   WHERE id = NEW.conversation_id AND (last_message_at IS NULL OR last_message_at <= NEW.created_at);
  IF NEW.sender_id IS NOT NULL THEN
    UPDATE public.app_conversation_members SET last_read_at = greatest(last_read_at, NEW.created_at)
     WHERE conversation_id = NEW.conversation_id AND user_id = NEW.sender_id;
  END IF;

  IF NEW.source NOT IN ('app','system') THEN RETURN NEW; END IF;

  IF NEW.sender_id IS NULL OR public.is_staff(NEW.sender_id) THEN
    sender_name := coalesce(NEW.author_label, CASE WHEN c.desk IS NOT NULL THEN public.app_desk_label(c.desk) ELSE 'Tech Faculty' END);
  ELSE
    SELECT coalesce(nullif(p.name, ''), 'New message') INTO sender_name FROM public.profiles p WHERE p.id = NEW.sender_id;
  END IF;

  IF c.kind IN ('direct','support','submission') THEN
    INSERT INTO public.app_notifications (user_id, kind, title, body, link)
    SELECT m.user_id, 'message', coalesce(sender_name, 'New message'), left(NEW.body, 200), '/chat/' || NEW.conversation_id
      FROM public.app_conversation_members m
     WHERE m.conversation_id = NEW.conversation_id AND m.user_id IS DISTINCT FROM NEW.sender_id AND NOT m.muted;
  END IF;
  RETURN NEW;
END $$;