-- Businesses: the third account type next to talent and students (Bill, 28 Nov 2026).
-- One row per business, de-duplicated by WhatsApp/phone number. Rows come from the
-- 2-minute sign-up at /business, from every hiring brief or service order (trigger below),
-- or are pre-created by staff for businesses we run into (they claim them with claim_token).
-- Each row can be tagged to the talent who brought it (referred_by) for the tasker task
-- "sign up 10 businesses" and the leaderboard. Only verified rows count for that task.

CREATE TABLE IF NOT EXISTS public.businesses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_name text,
  phone text NOT NULL,
  phone_key text NOT NULL,
  email text,
  sector text,
  city text,
  state text,
  country text NOT NULL DEFAULT 'Nigeria',
  website text,
  sells text,
  needs text[] NOT NULL DEFAULT '{}',
  problems text,
  stage text NOT NULL DEFAULT 'signed_up'
    CHECK (stage IN ('signed_up', 'verified', 'audited', 'offered', 'paid', 'repeat', 'lost')),
  source text NOT NULL DEFAULT 'signup'
    CHECK (source IN ('signup', 'brief', 'tasker', 'precreated', 'lead')),
  referred_by uuid REFERENCES public.talent_profiles(id) ON DELETE SET NULL,
  referred_by_text text,
  brief_id uuid REFERENCES public.business_briefs(id) ON DELETE SET NULL,
  claim_token uuid NOT NULL DEFAULT gen_random_uuid(),
  claimed_at timestamptz,
  user_id uuid,
  verified_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS businesses_phone_key_idx ON public.businesses (phone_key);
CREATE UNIQUE INDEX IF NOT EXISTS businesses_claim_token_idx ON public.businesses (claim_token);
CREATE INDEX IF NOT EXISTS businesses_referred_by_idx ON public.businesses (referred_by);
CREATE INDEX IF NOT EXISTS businesses_stage_idx ON public.businesses (stage);

-- Digits only, Nigerian numbers in 234 form, so 0803..., +234 803... and 234803... match.
CREATE OR REPLACE FUNCTION public.business_phone_key(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN d ~ '^0[789][01][0-9]{8}$' THEN '234' || substr(d, 2)
    WHEN d ~ '^[789][01][0-9]{8}$' THEN '234' || d
    ELSE d
  END
  FROM (SELECT regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') AS d) s
$$;

ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
GRANT ALL ON public.businesses TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.businesses TO authenticated;

DROP POLICY IF EXISTS "Admins manage businesses" ON public.businesses;
CREATE POLICY "Admins manage businesses" ON public.businesses
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Owners read their business" ON public.businesses;
CREATE POLICY "Owners read their business" ON public.businesses
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- Every hiring brief / service order becomes (or updates) a business record.
CREATE OR REPLACE FUNCTION public.business_from_brief()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  k text := public.business_phone_key(NEW.phone);
BEGIN
  IF length(k) < 7 THEN
    RETURN NEW;
  END IF;
  INSERT INTO public.businesses (name, contact_name, phone, phone_key, email, city, country, needs, problems, source, brief_id)
  VALUES (
    NEW.company, NEW.contact_name, NEW.phone, k, NEW.email, NEW.city, coalesce(NEW.country, 'Nigeria'),
    CASE WHEN NEW.project_title IS NULL THEN '{}' ELSE ARRAY[NEW.project_title] END,
    NEW.description, 'brief', NEW.id
  )
  ON CONFLICT (phone_key) DO UPDATE SET
    needs = (SELECT array_agg(DISTINCT n) FROM unnest(public.businesses.needs || EXCLUDED.needs) n),
    email = coalesce(public.businesses.email, EXCLUDED.email),
    city = coalesce(public.businesses.city, EXCLUDED.city),
    brief_id = coalesce(public.businesses.brief_id, EXCLUDED.brief_id),
    updated_at = now();
  RETURN NEW;
EXCEPTION WHEN others THEN
  -- Never block a brief because of the business copy.
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS business_from_brief ON public.business_briefs;
CREATE TRIGGER business_from_brief
  AFTER INSERT ON public.business_briefs
  FOR EACH ROW EXECUTE FUNCTION public.business_from_brief();

-- Backfill: every brief so far becomes a business (oldest first, one row per number).
INSERT INTO public.businesses (name, contact_name, phone, phone_key, email, city, country, needs, problems, source, brief_id, created_at)
SELECT DISTINCT ON (public.business_phone_key(b.phone))
  b.company, b.contact_name, b.phone, public.business_phone_key(b.phone), b.email, b.city, coalesce(b.country, 'Nigeria'),
  ARRAY[b.project_title], b.description, 'brief', b.id, b.created_at
FROM public.business_briefs b
WHERE length(public.business_phone_key(b.phone)) >= 7
ORDER BY public.business_phone_key(b.phone), b.created_at
ON CONFLICT (phone_key) DO NOTHING;

-- For the signed-in talent: businesses they signed up (all, and verified ones that count for pay).
CREATE OR REPLACE FUNCTION public.get_my_business_signups()
RETURNS json LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT json_build_object(
    'total', count(b.id),
    'verified', count(b.id) FILTER (WHERE b.verified_at IS NOT NULL),
    'paid', count(b.id) FILTER (WHERE b.stage IN ('paid', 'repeat'))
  )
  FROM public.talent_profiles t
  LEFT JOIN public.businesses b ON b.referred_by = t.id
  WHERE t.user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.get_my_business_signups() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_business_signups() TO authenticated;
