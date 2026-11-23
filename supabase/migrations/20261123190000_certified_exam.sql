-- Tech Faculty Certified (Bill, 23 Nov 2026): a ₦3,500 assessed certificate
-- anyone can earn. Orders use the existing product_orders flow (item
-- "certified_exam"); attempts are logged here and graded on the server.

CREATE TABLE IF NOT EXISTS public.certified_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.product_orders(id) ON DELETE CASCADE,
  track text NOT NULL,
  score integer NOT NULL CHECK (score BETWEEN 0 AND 20),
  passed boolean NOT NULL,
  candidate_name text,
  certificate_number text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS certified_attempts_order_idx ON public.certified_attempts (order_id, created_at);

-- Only the server (service role) reads and writes attempts.
ALTER TABLE public.certified_attempts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins read certified attempts" ON public.certified_attempts;
CREATE POLICY "Admins read certified attempts" ON public.certified_attempts
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Orders file a lead under interest "certified_exam": add it to the allowed
-- list, keeping whatever values the live constraint already allows.
DO $$
DECLARE def text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO def FROM pg_constraint WHERE conname = 'leads_interest_check';
  IF def IS NOT NULL AND position('certified_exam' IN def) = 0 THEN
    EXECUTE 'ALTER TABLE public.leads DROP CONSTRAINT leads_interest_check';
    EXECUTE 'ALTER TABLE public.leads ADD CONSTRAINT leads_interest_check '
      || regexp_replace(def, '::text\]\)', '::text, ''certified_exam''::text])');
  END IF;
END $$;
