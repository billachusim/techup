-- Tech Faculty app: rate an order after it is paid or delivered.
-- One rating per order (1-5 stars and an optional comment), editable by the customer.
-- The Business desk (GM) team gets an alert for every rating; 3 stars or fewer is flagged.
--
-- Additive only. Needs 20261204000000_app_desks.sql first (app_staff_desks).

CREATE TABLE IF NOT EXISTS public.app_order_reviews (
  brief_id uuid PRIMARY KEY REFERENCES public.business_briefs(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text CHECK (char_length(comment) <= 1000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_order_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app order reviews staff read" ON public.app_order_reviews FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));
GRANT SELECT ON public.app_order_reviews TO authenticated;

CREATE OR REPLACE FUNCTION public.app_rate_order(p_brief uuid, p_rating int, p_comment text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  b business_briefs%ROWTYPE;
  v_title text;
BEGIN
  IF auth.uid() IS NULL OR auth.email() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN RAISE EXCEPTION 'Pick 1 to 5 stars'; END IF;
  SELECT * INTO b FROM business_briefs WHERE id = p_brief AND lower(email) = lower(auth.email());
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF b.paid_at IS NULL AND lower(coalesce(b.status, '')) NOT IN ('delivered','completed','closed') THEN
    RAISE EXCEPTION 'You can rate an order once it is paid or delivered';
  END IF;
  INSERT INTO app_order_reviews (brief_id, user_id, rating, comment)
  VALUES (p_brief, auth.uid(), p_rating, nullif(left(trim(coalesce(p_comment, '')), 1000), ''))
  ON CONFLICT (brief_id) DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = now();

  v_title := CASE WHEN p_rating <= 3 THEN 'Low rating: ' ELSE 'New rating: ' END
             || p_rating || ' stars for ' || left(coalesce(b.project_title, 'an order'), 80);
  INSERT INTO app_notifications (user_id, kind, title, body, link)
  SELECT DISTINCT s.user_id, 'staff', v_title,
         left(coalesce(nullif(b.company, ''), b.email) || coalesce(': ' || nullif(trim(p_comment), ''), ''), 400), NULL
    FROM app_staff_desks s WHERE s.desk = 'gm';
END $$;
REVOKE ALL ON FUNCTION public.app_rate_order(uuid, int, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_rate_order(uuid, int, text) TO authenticated;

-- My orders now carry my rating.
DROP FUNCTION IF EXISTS public.app_my_briefs();
CREATE FUNCTION public.app_my_briefs()
RETURNS TABLE (id uuid, project_title text, company text, status text, quote_amount numeric, quote_note text,
               pay_link_url text, paid_at timestamptz, created_at timestamptz, my_rating smallint, my_comment text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT b.id, b.project_title, b.company, b.status, b.quote_amount::numeric, b.quote_note, b.pay_link_url, b.paid_at, b.created_at,
         r.rating, r.comment
    FROM public.business_briefs b
    LEFT JOIN public.app_order_reviews r ON r.brief_id = b.id
   WHERE auth.email() IS NOT NULL AND lower(b.email) = lower(auth.email())
   ORDER BY b.created_at DESC LIMIT 50
$$;
REVOKE ALL ON FUNCTION public.app_my_briefs() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_my_briefs() TO authenticated;
