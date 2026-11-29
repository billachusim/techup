-- Gadget price mirror at techfaculty.ng/gadgets (Bill, 29 Nov 2026; launch pack section 1).
-- One row per model + variant + condition, each with a real dated check. Public pages read
-- active rows only; only admins add or change prices (form at /admin/gadgets).
CREATE TABLE IF NOT EXISTS public.gadget_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('phones', 'laptops', 'power-banks', 'accessories')),
  brand text NOT NULL,
  brand_slug text NOT NULL,
  model text NOT NULL,
  slug text NOT NULL,
  variant text,
  condition text NOT NULL CHECK (condition IN ('new', 'uk_used', 'ng_used')),
  price_low integer NOT NULL CHECK (price_low > 0),
  price_high integer NOT NULL CHECK (price_high >= price_low),
  currency text NOT NULL DEFAULT 'NGN',
  checked_at date NOT NULL,
  checked_by text,
  source text NOT NULL,
  specs text[] NOT NULL DEFAULT '{}',
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gadget_prices_page_idx ON public.gadget_prices (category, brand_slug, slug) WHERE active;

ALTER TABLE public.gadget_prices ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.gadget_prices TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.gadget_prices TO authenticated;
GRANT ALL ON public.gadget_prices TO service_role;

DROP POLICY IF EXISTS "Anyone reads active gadget prices" ON public.gadget_prices;
CREATE POLICY "Anyone reads active gadget prices" ON public.gadget_prices
  FOR SELECT TO anon, authenticated USING (active OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins manage gadget prices" ON public.gadget_prices;
CREATE POLICY "Admins manage gadget prices" ON public.gadget_prices
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
