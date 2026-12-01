CREATE OR REPLACE FUNCTION public.guard_role_match_talent_update()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE
  _status text;
BEGIN
  IF auth.uid() IS NULL OR public.is_staff(auth.uid()) THEN
    RETURN NEW;
  END IF;
  _status := NEW.status;
  NEW := OLD;
  NEW.status := _status;
  RETURN NEW;
END;
$function$;