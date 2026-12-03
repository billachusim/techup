CREATE OR REPLACE FUNCTION public.app_open_desk(p_desk text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF NOT (p_desk = ANY (public.app_desks_for(auth.uid())) OR public.is_staff(auth.uid())) THEN
    RAISE EXCEPTION 'This desk is not open for your account';
  END IF;
  RETURN public.app_ensure_desk(auth.uid(), p_desk);
END $$;

CREATE OR REPLACE FUNCTION public.app_open_support()
RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT public.app_open_desk('support')
$$;

CREATE OR REPLACE FUNCTION public.app_open_my_desks()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE d text; n integer := 0;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  FOREACH d IN ARRAY public.app_desks_for(auth.uid()) LOOP
    PERFORM public.app_ensure_desk(auth.uid(), d);
    n := n + 1;
  END LOOP;
  RETURN n;
END $$;