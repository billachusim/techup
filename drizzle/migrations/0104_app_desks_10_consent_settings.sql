CREATE OR REPLACE FUNCTION public.app_set_data_consent(p_on boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO public.app_data_consent (user_id, ai_research, decided_at) VALUES (auth.uid(), coalesce(p_on, false), now())
  ON CONFLICT (user_id) DO UPDATE SET ai_research = EXCLUDED.ai_research, decided_at = now();
END $$;

CREATE OR REPLACE FUNCTION public.app_my_settings()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'rules_accepted', EXISTS (SELECT 1 FROM public.app_rules_accepted WHERE user_id = auth.uid()),
    'member_chats_enabled', coalesce((SELECT (value)::text::boolean FROM public.app_settings WHERE key = 'member_chats_enabled'), false),
    'muted', public.app_is_banned(auth.uid()),
    'data_consent', (SELECT ai_research FROM public.app_data_consent WHERE user_id = auth.uid()),
    'desks', to_jsonb(public.app_desks_for(auth.uid())))
$$;