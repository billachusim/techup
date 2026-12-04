-- Tech Faculty Work: the workspace owner account, and admins Bill can add by email.
-- thetechfaculty@gmail.com is "Tech Faculty NG" (Slack owner U05DRHRLT42): admin, named Tech Faculty NG.
-- Staff (user_roles admin/recruiter) never see the talent/student/business picker.

-- ---------- Owner account ----------
UPDATE public.profiles p SET name = 'Tech Faculty NG', slack_user_id = 'U05DRHRLT42', updated_at = now()
  FROM auth.users u
 WHERE u.id = p.id AND lower(u.email) = 'thetechfaculty@gmail.com';

INSERT INTO public.user_roles (user_id, role)
SELECT u.id, 'admin'::public.app_role FROM auth.users u WHERE lower(u.email) = 'thetechfaculty@gmail.com'
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.app_work_owner_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(
    (SELECT user_id FROM public.app_slack_people WHERE slack_user_id = 'U05DRHRLT42' AND user_id IS NOT NULL),
    (SELECT id FROM auth.users WHERE lower(email) = 'thetechfaculty@gmail.com' LIMIT 1))
$$;

-- ---------- Staff skip onboarding ----------
CREATE OR REPLACE FUNCTION public.app_work_my_roles()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('roles', coalesce((SELECT to_jsonb(roles) FROM public.app_work_roles WHERE user_id = auth.uid()), '[]'::jsonb),
    'business_role', (SELECT business_role FROM public.app_work_roles WHERE user_id = auth.uid()),
    'onboarded', EXISTS (SELECT 1 FROM public.app_work_roles WHERE user_id = auth.uid()) OR public.is_staff(auth.uid()),
    'audiences', to_jsonb(public.app_user_audiences(auth.uid())))
$$;

-- ---------- Admins (Workspace settings > Admins) ----------
CREATE OR REPLACE FUNCTION public.app_work_admins()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE owner uuid := public.app_work_owner_id();
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Only admins can see this'; END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object('user_id', x.user_id, 'name', x.name, 'email', x.email, 'role', x.role,
                                        'is_owner', x.user_id = owner)
                     ORDER BY (x.user_id = owner) DESC, x.name)
      FROM (SELECT r.user_id, nullif(p.name, '') AS name, coalesce(nullif(p.email, ''), u.email) AS email,
                   CASE WHEN bool_or(r.role = 'admin') THEN 'admin' ELSE 'recruiter' END AS role
              FROM public.user_roles r
              JOIN auth.users u ON u.id = r.user_id
              LEFT JOIN public.profiles p ON p.id = r.user_id
             WHERE r.role IN ('admin', 'recruiter')
             GROUP BY r.user_id, p.name, p.email, u.email) x), '[]'::jsonb);
END $$;

CREATE OR REPLACE FUNCTION public.app_work_set_admin(p_email text, p_on boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE target uuid;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Only admins can change admins'; END IF;
  SELECT id INTO target FROM auth.users WHERE lower(email) = lower(trim(p_email)) LIMIT 1;
  IF target IS NULL THEN RAISE EXCEPTION 'No account uses that email yet. Ask them to sign up first'; END IF;
  IF p_on THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (target, 'admin') ON CONFLICT DO NOTHING;
  ELSE
    IF target = public.app_work_owner_id() THEN RAISE EXCEPTION 'The workspace owner stays an admin'; END IF;
    IF target = auth.uid() THEN RAISE EXCEPTION 'You can''t remove yourself'; END IF;
    DELETE FROM public.user_roles WHERE user_id = target AND role IN ('admin', 'recruiter');
  END IF;
  RETURN jsonb_build_object('user_id', target, 'admin', p_on);
END $$;

REVOKE ALL ON FUNCTION public.app_work_owner_id() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.app_work_admins() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.app_work_set_admin(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_owner_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.app_work_admins() TO authenticated;
GRANT EXECUTE ON FUNCTION public.app_work_set_admin(text, boolean) TO authenticated;
