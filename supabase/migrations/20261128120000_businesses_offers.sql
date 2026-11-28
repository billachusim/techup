-- Businesses as suppliers too (Bill, 28 Nov 2026): what a business can offer other businesses
-- or our community, so requests we can't serve (e.g. braids, lashes) can be passed to them.
ALTER TABLE public.businesses ADD COLUMN IF NOT EXISTS offers text;
CREATE INDEX IF NOT EXISTS businesses_offers_idx ON public.businesses USING gin (to_tsvector('simple', coalesce(offers, '') || ' ' || coalesce(sells, '')));
