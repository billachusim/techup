-- Tech Faculty Work: onboarding roles, away / pause notifications, reaction alerts (Bill, 4 Dec 2026).
-- Additive. Needs 20261205000000_work_slack_import.sql and 20261204210000_app_notify_prefs.sql first.

-- ---------- Roles chosen at onboarding ----------
-- People pick talent, student or business (or several). Business reps say founder or project manager.
-- This only decides chat channels and desks; real talent, student and business records stay on the website.
CREATE TABLE IF NOT EXISTS public.app_work_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  roles text[] NOT NULL DEFAULT '{}',
  business_role text CHECK (business_role IN ('founder','project_manager')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_work_roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own work roles" ON public.app_work_roles;
CREATE POLICY "own work roles" ON public.app_work_roles FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_staff(auth.uid()));

-- Audiences now also count the roles picked in Tech Faculty Work.
CREATE OR REPLACE FUNCTION public.app_user_audiences(p_user uuid)
RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH w AS (SELECT coalesce((SELECT roles FROM public.app_work_roles WHERE user_id = p_user), '{}') AS r)
  SELECT array_remove(ARRAY[
    'everyone',
    CASE WHEN EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user AND faculty_id IS NOT NULL) OR 'student' = ANY (w.r) THEN 'students' END,
    CASE WHEN EXISTS (SELECT 1 FROM public.talent_profiles WHERE user_id = p_user) OR 'talent' = ANY (w.r) THEN 'talents' END,
    CASE WHEN EXISTS (SELECT 1 FROM public.businesses WHERE user_id = p_user) OR 'business' = ANY (w.r) THEN 'businesses' END,
    CASE WHEN EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = p_user AND role IN ('admin','recruiter')) THEN 'staff' END
  ], NULL)
  FROM w
$$;

-- Save my roles and join the matching channels: #general for everyone, #talents-general, #students-general.
CREATE OR REPLACE FUNCTION public.app_work_set_roles(p_roles text[], p_business_role text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v text[]; joined int := 0; n int;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT coalesce(array_agg(DISTINCT r), '{}') INTO v FROM unnest(coalesce(p_roles, '{}')) r WHERE r IN ('talent','student','business');
  INSERT INTO public.app_work_roles (user_id, roles, business_role, updated_at)
  VALUES (auth.uid(), v, CASE WHEN 'business' = ANY (v) AND p_business_role IN ('founder','project_manager') THEN p_business_role END, now())
  ON CONFLICT (user_id) DO UPDATE SET roles = EXCLUDED.roles, business_role = EXCLUDED.business_role, updated_at = now();

  INSERT INTO public.app_conversation_members (conversation_id, user_id, last_read_at)
  SELECT c.id, auth.uid(), now() FROM public.app_conversations c
   WHERE c.archived_at IS NULL AND (
         c.slack_channel_id = 'C05DJTURDM4'
      OR (c.slack_channel_id = 'C0CNHHA546L' AND 'talent' = ANY (v))
      OR (c.slack_channel_id = 'C0C5G8M39T7' AND 'student' = ANY (v))
      OR (c.kind = 'channel' AND c.auto_join AND NOT c.is_private AND c.audience = ANY (public.app_user_audiences(auth.uid()))))
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS n = ROW_COUNT; joined := n;
  PERFORM public.app_open_my_desks();
  RETURN jsonb_build_object('roles', to_jsonb(v), 'joined', joined);
END $$;

CREATE OR REPLACE FUNCTION public.app_work_my_roles()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('roles', coalesce((SELECT to_jsonb(roles) FROM public.app_work_roles WHERE user_id = auth.uid()), '[]'::jsonb),
    'business_role', (SELECT business_role FROM public.app_work_roles WHERE user_id = auth.uid()),
    'onboarded', EXISTS (SELECT 1 FROM public.app_work_roles WHERE user_id = auth.uid()),
    'audiences', to_jsonb(public.app_user_audiences(auth.uid())))
$$;

-- ---------- Away, and pause notifications ----------
ALTER TABLE public.app_user_status ADD COLUMN IF NOT EXISTS away boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.app_work_set_presence(p_away boolean DEFAULT NULL, p_pause_until timestamptz DEFAULT NULL, p_clear_pause boolean DEFAULT false)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  INSERT INTO public.app_user_status (user_id, away, dnd_until, updated_at)
  VALUES (auth.uid(), coalesce(p_away, false), CASE WHEN p_clear_pause THEN NULL ELSE p_pause_until END, now())
  ON CONFLICT (user_id) DO UPDATE SET
    away = coalesce(p_away, app_user_status.away),
    dnd_until = CASE WHEN p_clear_pause THEN NULL ELSE coalesce(p_pause_until, app_user_status.dnd_until) END,
    updated_at = now();
END $$;

-- Pushes respect "Pause notifications" (the Alerts list still keeps everything).
CREATE OR REPLACE FUNCTION public.app_push_allowed(p_user uuid, p_kind text, p_at timestamptz DEFAULT now())
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r app_notify_prefs%ROWTYPE;
  h int;
BEGIN
  IF EXISTS (SELECT 1 FROM app_user_status s WHERE s.user_id = p_user AND s.dnd_until IS NOT NULL AND s.dnd_until > p_at) THEN
    RETURN false;
  END IF;
  SELECT * INTO r FROM app_notify_prefs WHERE user_id = p_user;
  IF NOT FOUND THEN RETURN true; END IF;
  IF app_notify_category(p_kind) = ANY (r.muted) THEN RETURN false; END IF;
  IF r.quiet_from IS NOT NULL AND r.quiet_to IS NOT NULL AND r.quiet_from <> r.quiet_to THEN
    h := extract(hour FROM (p_at AT TIME ZONE 'UTC') + make_interval(mins => r.utc_offset_min))::int;
    IF r.quiet_from < r.quiet_to THEN
      IF h >= r.quiet_from AND h < r.quiet_to THEN RETURN false; END IF;
    ELSE
      IF h >= r.quiet_from OR h < r.quiet_to THEN RETURN false; END IF;
    END IF;
  END IF;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.app_push_allowed(uuid, text, timestamptz) FROM PUBLIC, anon, authenticated;

-- Reactions count with mentions and replies in push settings.
CREATE OR REPLACE FUNCTION public.app_notify_category(p_kind text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_kind IN ('message','project','staff') THEN 'chats'
    WHEN p_kind IN ('mention','thread','everyone','channel','reaction') THEN 'mentions'
    WHEN p_kind = 'reminder' THEN 'reminders'
    WHEN p_kind = 'broadcast' THEN 'news'
    ELSE 'money'
  END
$$;

-- ---------- Reactions show in Activity ----------
-- One alert per message per hour, so a pile of reactions doesn't flood anyone.
CREATE OR REPLACE FUNCTION public.app_after_reaction()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.app_messages%ROWTYPE; who text; v_link text;
BEGIN
  BEGIN
    SELECT * INTO m FROM public.app_messages WHERE id = NEW.message_id;
    IF m.sender_id IS NULL OR m.sender_id = NEW.user_id OR m.deleted_at IS NOT NULL THEN RETURN NEW; END IF;
    v_link := '/chat/' || m.conversation_id || CASE WHEN m.thread_root IS NOT NULL THEN '?thread=' || m.thread_root ELSE '' END;
    IF EXISTS (SELECT 1 FROM public.app_notifications n WHERE n.user_id = m.sender_id AND n.kind = 'reaction'
                AND n.link = v_link AND n.body = left(m.body, 200) AND n.created_at > now() - interval '1 hour') THEN
      RETURN NEW;
    END IF;
    SELECT coalesce(nullif(p.name, ''), 'Someone') INTO who FROM public.profiles p WHERE p.id = NEW.user_id;
    INSERT INTO public.app_notifications (user_id, kind, title, body, link)
    VALUES (m.sender_id, 'reaction', coalesce(who, 'Someone') || ' reacted ' || NEW.emoji || ' to your message', left(m.body, 200), v_link);
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_after_reaction: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_after_reaction ON public.app_message_reactions;
CREATE TRIGGER app_after_reaction AFTER INSERT ON public.app_message_reactions
  FOR EACH ROW EXECUTE FUNCTION public.app_after_reaction();

REVOKE ALL ON FUNCTION public.app_work_set_roles(text[], text), public.app_work_my_roles(),
  public.app_work_set_presence(boolean, timestamptz, boolean), public.app_after_reaction() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_set_roles(text[], text), public.app_work_my_roles(),
  public.app_work_set_presence(boolean, timestamptz, boolean) TO authenticated;
