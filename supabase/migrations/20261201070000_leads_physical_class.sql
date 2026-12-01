-- Physical classes pre-registration on the location pages (Bill, 1 Dec 2026) files a lead
-- under interest "physical_class": add it to the allowed list, keeping the live values.
DO $$
DECLARE def text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO def FROM pg_constraint WHERE conname = 'leads_interest_check';
  IF def IS NOT NULL AND position('physical_class' IN def) = 0 THEN
    EXECUTE 'ALTER TABLE public.leads DROP CONSTRAINT leads_interest_check';
    EXECUTE 'ALTER TABLE public.leads ADD CONSTRAINT leads_interest_check '
      || regexp_replace(def, '::text\]\)', '::text, ''physical_class''::text])');
  END IF;
END $$;
