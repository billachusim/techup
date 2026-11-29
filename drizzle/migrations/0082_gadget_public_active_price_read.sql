DROP POLICY IF EXISTS "Anyone reads active gadget prices" ON public.gadget_prices;

CREATE POLICY "Public reads active gadget prices"
ON public.gadget_prices
FOR SELECT TO anon
USING (active);

CREATE POLICY "Users read active and admins read all gadget prices"
ON public.gadget_prices
FOR SELECT TO authenticated
USING (active OR public.has_role((select auth.uid()), 'admin'));