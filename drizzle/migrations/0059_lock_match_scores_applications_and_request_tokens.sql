-- 1. Talent can only change the status of their own match; every other column is kept.
CREATE OR REPLACE FUNCTION public.guard_role_match_talent_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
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
$$;

DROP TRIGGER IF EXISTS role_match_guard_talent_update ON public.role_matches;
CREATE TRIGGER role_match_guard_talent_update
  BEFORE UPDATE ON public.role_matches
  FOR EACH ROW EXECUTE FUNCTION public.guard_role_match_talent_update();

-- 2. A talent's own application always starts as 'applied'.
CREATE OR REPLACE FUNCTION public.guard_talent_application_insert()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_staff(auth.uid()) THEN
    RETURN NEW;
  END IF;
  NEW.status := 'applied';
  NEW.created_at := now();
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS talent_application_guard_insert ON public.talent_applications;
CREATE TRIGGER talent_application_guard_insert
  BEFORE INSERT ON public.talent_applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_talent_application_insert();

-- 3. Private per-submission code for briefs, known only to the submitting browser.
ALTER TABLE public.business_briefs ADD COLUMN IF NOT EXISTS notify_token uuid;
GRANT INSERT (notify_token) ON public.business_briefs TO anon, authenticated;

-- 4. Private per-request code for talent intro requests, returned only to the requester.
ALTER TABLE public.talent_interest_requests ADD COLUMN IF NOT EXISTS notify_token uuid;

DROP FUNCTION IF EXISTS public.request_talent_intro(uuid, text, text, text, text, text);
CREATE FUNCTION public.request_talent_intro(
  _profile_id uuid,
  _requester_name text,
  _requester_contact text,
  _requester_org text DEFAULT NULL::text,
  _message text DEFAULT NULL::text,
  _source text DEFAULT 'talent_pool'::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  clean_name text := btrim(coalesce(_requester_name, ''));
  clean_contact text := btrim(coalesce(_requester_contact, ''));
  _token uuid := gen_random_uuid();
BEGIN
  IF length(clean_name) < 2 OR length(clean_contact) < 5 THEN
    RAISE EXCEPTION 'Please provide your name and a contact we can reply to';
  END IF;

  -- Only talent listed in the public pool can be requested.
  IF NOT EXISTS (SELECT 1 FROM public.talent_profiles WHERE id = _profile_id AND is_public = true) THEN
    RAISE EXCEPTION 'Talent not found';
  END IF;

  -- The request goes to staff; staff decide whether to mark the talent "Client interested".
  INSERT INTO public.talent_interest_requests (
    talent_profile_id, requester_name, requester_org, requester_contact, message, source, notify_token
  ) VALUES (
    _profile_id,
    left(clean_name, 120),
    nullif(left(btrim(coalesce(_requester_org, '')), 160), ''),
    left(clean_contact, 160),
    nullif(left(btrim(coalesce(_message, '')), 1000), ''),
    left(coalesce(_source, 'talent_pool'), 40),
    _token
  );
  RETURN _token;
END;
$$;

REVOKE ALL ON FUNCTION public.request_talent_intro(uuid, text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.request_talent_intro(uuid, text, text, text, text, text) TO anon, authenticated, service_role;