-- TF Work: website posts after the 6 Dec cutover showed raw "<@tfw:<user id>>" mention tokens
-- (e.g. the #general talent pool welcomes). The server now writes "@Name"; this fixes the rows
-- already posted and gives the app a safe name lookup for any raw token left.

-- Name lookup for members (display names are already shown to every member in chats and lists).
CREATE OR REPLACE FUNCTION public.app_work_member_name(p_user uuid)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.app_work_name(p_user) WHERE auth.uid() IS NOT NULL
$$;
REVOKE ALL ON FUNCTION public.app_work_member_name(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_member_name(uuid) TO authenticated;

-- Rewrite raw tokens in messages already posted.
DO $$
DECLARE r record; b text; m text[];
BEGIN
  FOR r IN SELECT id, body FROM public.app_messages WHERE body ~ '<@tfw:[0-9a-f-]{36}>' LOOP
    b := r.body;
    FOR m IN SELECT regexp_matches(r.body, '<@tfw:([0-9a-f-]{36})>', 'g') LOOP
      b := replace(b, '<@tfw:' || m[1] || '>', '@' || public.app_work_name(m[1]::uuid));
    END LOOP;
    UPDATE public.app_messages SET body = b WHERE id = r.id;
  END LOOP;
END $$;
