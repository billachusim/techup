-- Tech Faculty Work: "New Members" app (Bill, 4 Dec 2026), like Slack's Slackbot join feed.
-- An app chat (kind 'app') under "Apps" in the sidebar. Only admins (staff) see it, nobody can post in it,
-- and one message is added for each person who:
--   1. creates a Tech Faculty account on the website (email or Google), or
--   2. opens Tech Faculty Work for the first time (finishes the first-time setup).
-- Each message says who, when, how, role, location, email and phone.
-- Today's joins (Lagos day) are filled in once, in time order.
-- Additive. Needs 20261205020000_work_roles_presence.sql and 20261205100000_work_owner_admins.sql first.

-- ---------- App chats ----------
ALTER TABLE public.app_conversations DROP CONSTRAINT IF EXISTS app_conversations_kind_check;
ALTER TABLE public.app_conversations ADD CONSTRAINT app_conversations_kind_check
  CHECK (kind IN ('support','channel','direct','project','submission','app'));

-- Nobody posts in an app chat from the app. The feed writes with app.feed_post = 'on'.
CREATE OR REPLACE FUNCTION public.app_can_post(p_conv uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT public.app_is_banned(auth.uid())
    AND (public.is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.app_rules_accepted WHERE user_id = auth.uid()))
    AND EXISTS (
      SELECT 1 FROM public.app_conversations c
      WHERE c.id = p_conv AND c.archived_at IS NULL AND c.kind <> 'app'
        AND (public.is_staff(auth.uid())
             OR (public.app_is_member(c.id) AND (NOT c.staff_only_posting OR public.app_is_moderator(c.id)))))
$$;

CREATE OR REPLACE FUNCTION public.app_check_app_post()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.app_conversations WHERE id = NEW.conversation_id AND kind = 'app')
     AND current_setting('app.feed_post', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION 'Sending messages to this app has been turned off';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_check_app_post ON public.app_messages;
CREATE TRIGGER app_check_app_post BEFORE INSERT ON public.app_messages
  FOR EACH ROW EXECUTE FUNCTION public.app_check_app_post();

-- Only staff can be in an app chat.
CREATE OR REPLACE FUNCTION public.app_check_app_member()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.app_conversations WHERE id = NEW.conversation_id AND kind = 'app')
     AND NOT public.is_staff(NEW.user_id) THEN
    RAISE EXCEPTION 'Only admins can see this app';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_check_app_member ON public.app_conversation_members;
CREATE TRIGGER app_check_app_member BEFORE INSERT OR UPDATE OF user_id, conversation_id ON public.app_conversation_members
  FOR EACH ROW EXECUTE FUNCTION public.app_check_app_member();

-- ---------- The New Members chat ----------
INSERT INTO public.app_conversations (kind, title, topic, is_private, created_by)
SELECT 'app', 'New Members', 'Everyone who joins Tech Faculty or Tech Faculty Work. Admins only.', true,
       public.app_work_owner_id()
 WHERE NOT EXISTS (SELECT 1 FROM public.app_conversations WHERE kind = 'app' AND title = 'New Members');

CREATE OR REPLACE FUNCTION public.app_new_members_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.app_conversations WHERE kind = 'app' AND title = 'New Members' AND archived_at IS NULL
   ORDER BY created_at LIMIT 1
$$;

-- Admins in, everyone else out. Runs on every post, so a new admin sees it from the next join.
CREATE OR REPLACE FUNCTION public.app_new_members_sync()
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid := public.app_new_members_id();
BEGIN
  IF cid IS NULL THEN RETURN; END IF;
  DELETE FROM public.app_conversation_members m
   WHERE m.conversation_id = cid AND NOT public.is_staff(m.user_id);
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
  SELECT DISTINCT cid, r.user_id, 'member' FROM public.user_roles r
   WHERE r.role IN ('admin', 'recruiter')
  ON CONFLICT DO NOTHING;
END $$;

-- One message per person per event.
CREATE TABLE IF NOT EXISTS public.app_join_feed (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  event text NOT NULL CHECK (event IN ('signup', 'work')),
  message_id uuid REFERENCES public.app_messages(id) ON DELETE SET NULL,
  at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event)
);
GRANT SELECT ON public.app_join_feed TO authenticated;
GRANT ALL ON public.app_join_feed TO service_role;
ALTER TABLE public.app_join_feed ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "staff read join feed" ON public.app_join_feed;
CREATE POLICY "staff read join feed" ON public.app_join_feed FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.app_new_members_post(p_user uuid, p_event text, p_at timestamptz DEFAULT now())
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  cid uuid := public.app_new_members_id();
  u auth.users%ROWTYPE;
  p public.profiles%ROWTYPE;
  t record;
  provider text;
  how text;
  roles text;
  place text;
  phone text;
  body text;
  mid uuid;
BEGIN
  IF cid IS NULL OR p_user IS NULL THEN RETURN NULL; END IF;
  IF EXISTS (SELECT 1 FROM public.app_join_feed WHERE user_id = p_user AND event = p_event) THEN RETURN NULL; END IF;
  SELECT * INTO u FROM auth.users WHERE id = p_user;
  IF u.id IS NULL THEN RETURN NULL; END IF;
  SELECT * INTO p FROM public.profiles WHERE id = p_user;
  SELECT tp.city, tp.phone, tp.whatsapp INTO t FROM public.talent_profiles tp WHERE tp.user_id = p_user LIMIT 1;

  provider := coalesce(u.raw_app_meta_data->>'provider', 'email');
  IF p_event = 'signup' THEN
    how := 'Website sign-up' || CASE WHEN provider = 'google' THEN ' with Google' ELSE ' with email' END;
  ELSE
    how := CASE
      WHEN EXISTS (SELECT 1 FROM public.app_slack_people WHERE user_id = p_user) THEN 'Moved over from Slack'
      WHEN u.created_at > p_at - interval '1 day' THEN 'New account, straight into Tech Faculty Work'
      ELSE 'Existing Tech Faculty account' END
      || CASE WHEN provider = 'google' THEN ' (Google sign-in)' ELSE '' END;
  END IF;

  roles := nullif(array_to_string(ARRAY(
    SELECT initcap(x) FROM unnest(coalesce(
      (SELECT r.roles FROM public.app_work_roles r WHERE r.user_id = p_user),
      ARRAY_REMOVE(ARRAY[
        CASE WHEN EXISTS (SELECT 1 FROM public.talent_profiles WHERE user_id = p_user) THEN 'talent' END,
        CASE WHEN p.faculty_id IS NOT NULL THEN 'student' END,
        CASE WHEN EXISTS (SELECT 1 FROM public.businesses WHERE user_id = p_user) THEN 'business' END], NULL))) x
  ), ', '), '');
  IF public.is_staff(p_user) THEN roles := concat_ws(', ', roles, 'Admin'); END IF;

  place := coalesce(nullif(trim(p.location), ''), nullif(trim(t.city), ''));
  phone := coalesce(nullif(trim(p.phone), ''), nullif(trim(t.whatsapp), ''), nullif(trim(t.phone), ''));

  body := '*' || coalesce(nullif(trim(p.name), ''), split_part(u.email, '@', 1), 'Someone') || '* '
       || CASE WHEN p_event = 'signup' THEN 'created a Tech Faculty account' ELSE 'joined Tech Faculty Work' END
       || E'\nWhen: ' || to_char(p_at AT TIME ZONE 'Africa/Lagos', 'Dy DD Mon, HH12:MI AM')
       || E'\nHow: ' || how
       || E'\nRole: ' || coalesce(roles, 'Not picked yet')
       || E'\nLocation: ' || coalesce(place, 'Not given')
       || E'\nEmail: ' || coalesce(nullif(p.email, ''), u.email, 'Not given')
       || E'\nPhone: ' || coalesce(phone, 'Not given')
       || CASE WHEN p.faculty_id IS NOT NULL THEN E'\nFaculty ID: ' || p.faculty_id ELSE '' END;

  PERFORM public.app_new_members_sync();
  PERFORM set_config('app.feed_post', 'on', true);
  INSERT INTO public.app_messages (conversation_id, sender_id, body, source, source_ref, author_label, created_at)
  VALUES (cid, NULL, left(body, 4000), 'system', 'join:' || p_event || ':' || p_user, 'New Members', p_at)
  RETURNING id INTO mid;
  PERFORM set_config('app.feed_post', 'off', true);
  INSERT INTO public.app_join_feed (user_id, event, message_id, at) VALUES (p_user, p_event, mid, p_at)
  ON CONFLICT DO NOTHING;
  RETURN mid;
EXCEPTION WHEN others THEN
  -- Never block a sign-up or onboarding because the feed failed.
  PERFORM set_config('app.feed_post', 'off', true);
  RAISE WARNING 'new members feed failed for %: %', p_user, SQLERRM;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.app_new_members_post(uuid, text, timestamptz), public.app_new_members_sync(),
  public.app_new_members_id() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_new_members_post(uuid, text, timestamptz), public.app_new_members_sync(),
  public.app_new_members_id() TO service_role;

-- ---------- Triggers ----------
-- Website sign-up: the profile row is made right after the account (handle_new_user). Posting after the
-- profile insert means the name, phone and location are there.
CREATE OR REPLACE FUNCTION public.app_join_feed_on_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.app_new_members_post(NEW.id, 'signup', now());
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_join_feed_on_profile ON public.profiles;
CREATE TRIGGER app_join_feed_on_profile AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.app_join_feed_on_profile();

-- First time in Tech Faculty Work: the first-time setup saves app_work_roles.
CREATE OR REPLACE FUNCTION public.app_join_feed_on_work()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  PERFORM public.app_new_members_post(NEW.user_id, 'work', now());
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_join_feed_on_work ON public.app_work_roles;
CREATE TRIGGER app_join_feed_on_work AFTER INSERT ON public.app_work_roles
  FOR EACH ROW EXECUTE FUNCTION public.app_join_feed_on_work();

-- ---------- Admins see it ----------
SELECT public.app_new_members_sync();

-- ---------- Today's joins (Lagos day), oldest first ----------
DO $$
DECLARE r record;
  day_start timestamptz := date_trunc('day', now() AT TIME ZONE 'Africa/Lagos') AT TIME ZONE 'Africa/Lagos';
BEGIN
  FOR r IN
    SELECT * FROM (
      SELECT u.id AS user_id, 'signup' AS event, u.created_at AS at FROM auth.users u
       WHERE u.created_at >= day_start AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = u.id)
      UNION ALL
      SELECT w.user_id, 'work', w.updated_at FROM public.app_work_roles w WHERE w.updated_at >= day_start
    ) x ORDER BY at
  LOOP
    PERFORM public.app_new_members_post(r.user_id, r.event, r.at);
  END LOOP;
END $$;
