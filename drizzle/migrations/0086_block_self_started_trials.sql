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
  -- Talent may never write 'trial' themselves; role_match_work_trial (runs after) converts
  -- an 'accepted' answer into a trial only when the role has a work trial.
  IF NEW.status = 'trial' AND OLD.status IS DISTINCT FROM 'trial' THEN
    RAISE EXCEPTION 'Only staff can start a work trial' USING ERRCODE = '42501';
  END IF;
  _status := NEW.status;
  NEW := OLD;
  NEW.status := _status;
  RETURN NEW;
END;
$function$;