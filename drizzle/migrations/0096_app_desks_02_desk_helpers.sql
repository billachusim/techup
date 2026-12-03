CREATE OR REPLACE FUNCTION public.app_desk_label(p_desk text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE p_desk WHEN 'hr' THEN 'Tech Faculty HR' WHEN 'accounts' THEN 'Tech Faculty Accounts'
                     WHEN 'gm' THEN 'Tech Faculty GM' ELSE 'Tech Faculty support' END
$$;

CREATE OR REPLACE FUNCTION public.app_desks_for(p_user uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT array_remove(ARRAY[
    'support',
    CASE WHEN 'talents' = ANY (a) THEN 'hr' END,
    CASE WHEN 'talents' = ANY (a) OR 'businesses' = ANY (a) THEN 'accounts' END,
    CASE WHEN 'businesses' = ANY (a) THEN 'gm' END
  ], NULL)
  FROM (SELECT public.app_user_audiences(p_user) AS a) x
$$;