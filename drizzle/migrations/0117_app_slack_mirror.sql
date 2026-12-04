-- lovable-cron-fallback-reviewed: owner-supplied migration; Slack DM history has to be read on a schedule, 10-minute cadence chosen by the owner
-- Slack -> app mirror and welcome desks at sign-up (Bill, 4 Dec 2026).
-- 1. Every Slack DM between Tech Faculty NG and a member, past and new, lands in that member's app desk chat
--    (talents: HR desk, everyone else: Miss Claire), as real messages labelled Slack. #talents-general and
--    #students-general land in the Talents lounge and Students lounge. One way only: Slack -> app.
-- 2. Anyone who signs up on techfaculty.ng gets their Support desk (and HR desk once they are a talent)
--    with a welcome message, so the app inbox is never empty.
-- The website job /api/public/jobs/slack-mirror does the Slack reading every 10 minutes (no AI).

-- ---------- Mirror state (website service role only) ----------
CREATE TABLE IF NOT EXISTS public.app_slack_mirror (
  channel_id text PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('im','channel')),
  slack_user_id text,
  last_ts text,                 -- newest Slack message copied so far
  seeded boolean NOT NULL DEFAULT false,
  copied integer NOT NULL DEFAULT 0,
  checked_at timestamptz,
  note text
);
ALTER TABLE public.app_slack_mirror ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app slack mirror staff read" ON public.app_slack_mirror;
CREATE POLICY "app slack mirror staff read" ON public.app_slack_mirror FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));

-- People whose Slack DMs are never copied (personal contacts, off-limits). Staff add rows.
CREATE TABLE IF NOT EXISTS public.app_slack_mirror_skip (
  slack_user_id text PRIMARY KEY,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_slack_mirror_skip ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app slack skip staff" ON public.app_slack_mirror_skip;
CREATE POLICY "app slack skip staff" ON public.app_slack_mirror_skip FOR ALL TO authenticated
  USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));
INSERT INTO public.app_slack_mirror_skip (slack_user_id, note)
VALUES ('U05JMNFPHB7', 'Bill''s own account'), ('U05DRHRLT42', 'Tech Faculty NG account')
ON CONFLICT DO NOTHING;

-- ---------- Copy a batch of Slack messages (service role only) ----------
-- Each row: {"user_id": member (DMs), "lounge": "talents" | "students" (channels), "ref": Slack ts,
--            "at": time, "from_us": bool, "sender_id": member who wrote it (channels, optional),
--            "label": name shown when there is no member, "body": text}.
CREATE OR REPLACE FUNCTION public.app_mirror_slack_rows(p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; u uuid; s uuid; d text; cid uuid; mid uuid; added int := 0; dup int := 0; skipped int := 0;
BEGIN
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 500 THEN RAISE EXCEPTION 'Send an array of at most 500 rows'; END IF;
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    BEGIN
      cid := NULL; s := NULL;
      IF coalesce(trim(r->>'body'), '') = '' OR coalesce(r->>'ref', '') = '' THEN skipped := skipped + 1; CONTINUE; END IF;
      IF r ? 'lounge' THEN
        SELECT id INTO cid FROM public.app_conversations
         WHERE kind = 'channel' AND archived_at IS NULL
           AND title = CASE r->>'lounge' WHEN 'talents' THEN 'Talents lounge' WHEN 'students' THEN 'Students lounge' END
         LIMIT 1;
        IF coalesce(r->>'sender_id', '') <> '' THEN
          s := (r->>'sender_id')::uuid;
          IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = s) THEN s := NULL; END IF;
        END IF;
        IF cid IS NULL THEN skipped := skipped + 1; CONTINUE; END IF;
        mid := public.app_post_system(cid, r->>'body', 'slack:' || (r->>'ref'), 'slack',
                 CASE WHEN s IS NULL THEN coalesce(nullif(r->>'label', ''), 'Slack') END,
                 coalesce((r->>'at')::timestamptz, now()), s);
      ELSE
        u := nullif(r->>'user_id', '')::uuid;
        IF u IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = u) THEN skipped := skipped + 1; CONTINUE; END IF;
        d := CASE WHEN 'hr' = ANY (public.app_desks_for(u)) THEN 'hr' ELSE 'claire' END;
        cid := public.app_ensure_desk(u, d);
        mid := public.app_post_system(cid, r->>'body', 'slack:' || (r->>'ref'), 'slack',
                 CASE WHEN coalesce((r->>'from_us')::boolean, false) THEN coalesce(nullif(r->>'label', ''), public.app_desk_label(d)) END,
                 coalesce((r->>'at')::timestamptz, now()),
                 CASE WHEN coalesce((r->>'from_us')::boolean, false) THEN NULL ELSE u END);
      END IF;
      IF mid IS NULL THEN dup := dup + 1; ELSE added := added + 1; END IF;
    EXCEPTION WHEN others THEN
      skipped := skipped + 1;
    END;
  END LOOP;
  RETURN jsonb_build_object('added', added, 'duplicates', dup, 'skipped', skipped);
END $$;
REVOKE ALL ON FUNCTION public.app_mirror_slack_rows(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_mirror_slack_rows(jsonb) TO service_role;

-- ---------- Welcome desks at sign-up ----------
CREATE OR REPLACE FUNCTION public.app_welcome_new_profile()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; first text;
BEGIN
  BEGIN
    first := split_part(trim(coalesce(NEW.name, '')), ' ', 1);
    cid := public.app_ensure_desk(NEW.id, 'support');
    PERFORM public.app_post_system(cid,
      'Welcome to Tech Faculty' || CASE WHEN first <> '' THEN ', ' || first ELSE '' END || '. '
      || 'This is your chat with our team. Ask us anything here, any time. '
      || 'You can also learn a skill, take paid tasks or order a service from the tabs below.',
      'welcome', 'website', 'Tech Faculty Support');
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_welcome_new_profile: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_welcome_new_profile ON public.profiles;
CREATE TRIGGER app_welcome_new_profile AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.app_welcome_new_profile();

CREATE OR REPLACE FUNCTION public.app_welcome_new_talent()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF NEW.user_id IS NULL OR (TG_OP = 'UPDATE' AND OLD.user_id IS NOT DISTINCT FROM NEW.user_id) THEN RETURN NEW; END IF;
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = NEW.user_id) THEN RETURN NEW; END IF;
    cid := public.app_ensure_desk(NEW.user_id, 'hr');
    PERFORM public.app_post_system(cid,
      'Welcome to the Tech Faculty talent team. This is your chat with HR: your entry task, reviews, '
      || 'pay and anything else about your work come here. We never charge to join or withdraw.',
      'welcome-hr', 'website', 'Tech Faculty HR');
  EXCEPTION WHEN others THEN
    RAISE WARNING 'app_welcome_new_talent: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_welcome_new_talent ON public.talent_profiles;
CREATE TRIGGER app_welcome_new_talent AFTER INSERT OR UPDATE OF user_id ON public.talent_profiles
  FOR EACH ROW EXECUTE FUNCTION public.app_welcome_new_talent();

-- ---------- Every 10 minutes ----------
INSERT INTO public.cron_secrets (job, secret)
VALUES ('slack-mirror', md5(random()::text || clock_timestamp()::text) || md5(gen_random_uuid()::text))
ON CONFLICT (job) DO NOTHING;

DO $$ BEGIN
  PERFORM cron.unschedule('app-slack-mirror');
EXCEPTION WHEN others THEN NULL; END $$;
SELECT cron.schedule('app-slack-mirror', '*/10 * * * *', $cron$
  SELECT net.http_post(
    url := 'https://techfaculty.ng/api/public/jobs/slack-mirror',
    headers := jsonb_build_object('Content-Type', 'application/json',
                 'x-cron-secret', (SELECT secret FROM public.cron_secrets WHERE job = 'slack-mirror')),
    body := '{"trigger":"cron"}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);
