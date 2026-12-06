-- Event registration on our own event pages (6 Dec 2026): the "Register" button on the Nnewi Tech
-- Meetup page pointed back at the same page. Registrations now file a lead under "event_registration".
DO $$
DECLARE def text;
BEGIN
  SELECT pg_get_constraintdef(oid) INTO def FROM pg_constraint WHERE conname = 'leads_interest_check';
  IF def IS NOT NULL AND position('event_registration' IN def) = 0 THEN
    EXECUTE 'ALTER TABLE public.leads DROP CONSTRAINT leads_interest_check';
    EXECUTE 'ALTER TABLE public.leads ADD CONSTRAINT leads_interest_check '
      || regexp_replace(def, '::text\]\)', '::text, ''event_registration''::text])');
  END IF;
END $$;

-- Bill, 6 Dec 2026: the Nnewi Tech Meetup resumes monthly from February 2027, on the last Saturday.
UPDATE public.events
   -- Same time of day as before; only the date moves to the first session, Saturday 27 Feb 2027.
   SET starts_at = ('2027-02-27'::date + (starts_at AT TIME ZONE 'UTC')::time) AT TIME ZONE 'UTC',
       ends_at   = CASE WHEN ends_at IS NULL THEN NULL
                        ELSE ('2027-02-27'::date + (ends_at AT TIME ZONE 'UTC')::time) AT TIME ZONE 'UTC' END,
       date_text = 'Last Saturday of every month, from February 2027'
 WHERE slug = 'nnewi-tech-meetup';
