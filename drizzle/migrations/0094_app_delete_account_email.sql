-- Account deletion also clears the email kept on the profile rows, so nothing
-- that identifies the person is left after "Delete account". Additive: replaces
-- the function from 20261203210000_app_messaging.sql with a stricter version.
CREATE OR REPLACE FUNCTION public.app_delete_my_account()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, auth AS $$
DECLARE
  me uuid := auth.uid();
  my_email text := lower(auth.email());
  placeholder text := 'deleted+' || replace(auth.uid()::text, '-', '') || '@deleted.invalid';
BEGIN
  IF me IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF public.is_staff(me) THEN RAISE EXCEPTION 'Staff accounts are removed by an admin'; END IF;
  INSERT INTO public.admin_audit_log (actor_email, action, target_table, target_id, subject, details)
  VALUES ('app', 'app.account_deleted', 'auth.users', me::text, NULL, '{}'::jsonb);
  DELETE FROM public.app_device_tokens WHERE user_id = me;
  DELETE FROM public.app_conversation_members WHERE user_id = me;
  UPDATE public.talent_profiles
     SET user_id = NULL, is_public = false, phone = NULL, whatsapp = NULL, bio = NULL, intro_video_url = NULL,
         linkedin_url = NULL, github_url = NULL, portfolio_url = NULL, full_name = 'Deleted account', email = NULL
    WHERE user_id = me OR (my_email IS NOT NULL AND lower(email) = my_email);
  UPDATE public.profiles SET name = 'Deleted account', phone = NULL, email = placeholder WHERE id = me;
  DELETE FROM auth.users WHERE id = me;
END $$;
REVOKE ALL ON FUNCTION public.app_delete_my_account() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_delete_my_account() TO authenticated;