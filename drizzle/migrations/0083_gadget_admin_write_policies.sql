DROP POLICY IF EXISTS "Admins manage gadget prices" ON public.gadget_prices;

CREATE POLICY "Admins insert gadget prices"
ON public.gadget_prices
FOR INSERT TO authenticated
WITH CHECK (public.has_role((select auth.uid()), 'admin'));

CREATE POLICY "Admins update gadget prices"
ON public.gadget_prices
FOR UPDATE TO authenticated
USING (public.has_role((select auth.uid()), 'admin'))
WITH CHECK (public.has_role((select auth.uid()), 'admin'));

CREATE POLICY "Admins delete gadget prices"
ON public.gadget_prices
FOR DELETE TO authenticated
USING (public.has_role((select auth.uid()), 'admin'));