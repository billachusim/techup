CREATE OR REPLACE FUNCTION public.app_post_system(p_conv uuid, p_body text, p_ref text DEFAULT NULL,
  p_source text DEFAULT 'system', p_label text DEFAULT NULL, p_at timestamptz DEFAULT NULL, p_sender uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mid uuid;
BEGIN
  IF p_conv IS NULL OR coalesce(trim(p_body), '') = '' THEN RETURN NULL; END IF;
  INSERT INTO public.app_messages (conversation_id, sender_id, body, source, source_ref, author_label, created_at)
  VALUES (p_conv, p_sender, left(p_body, 4000), p_source, p_ref, left(p_label, 80), coalesce(p_at, now()))
  ON CONFLICT (conversation_id, source, source_ref) WHERE source_ref IS NOT NULL DO NOTHING
  RETURNING id INTO mid;
  RETURN mid;
END $$;