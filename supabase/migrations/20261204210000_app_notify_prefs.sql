-- Tech Faculty app: per-category push settings and quiet hours.
--
-- The in-app Alerts list always keeps every alert. These settings only decide
-- whether a phone push is sent for it.
-- Categories group app_notifications.kind:
--   chats     : message, project, staff
--   mentions  : mention, thread, everyone, channel
--   reminders : reminder
--   news      : broadcast
--   money     : everything else (task approvals, pay, wallet; website default 'general')
--
-- Additive only. Needs 20261203230000_app_push_backup.sql first.

CREATE TABLE IF NOT EXISTS public.app_notify_prefs (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  muted text[] NOT NULL DEFAULT '{}',
  quiet_from smallint CHECK (quiet_from BETWEEN 0 AND 23),
  quiet_to smallint CHECK (quiet_to BETWEEN 0 AND 23),
  utc_offset_min smallint NOT NULL DEFAULT 60 CHECK (utc_offset_min BETWEEN -720 AND 840),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_notify_prefs ENABLE ROW LEVEL SECURITY;
-- No direct client access: read and write through the RPCs below.

CREATE OR REPLACE FUNCTION public.app_notify_category(p_kind text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_kind IN ('message','project','staff') THEN 'chats'
    WHEN p_kind IN ('mention','thread','everyone','channel') THEN 'mentions'
    WHEN p_kind = 'reminder' THEN 'reminders'
    WHEN p_kind = 'broadcast' THEN 'news'
    ELSE 'money'
  END
$$;

-- True when a push for this user and kind should be sent now.
CREATE OR REPLACE FUNCTION public.app_push_allowed(p_user uuid, p_kind text, p_at timestamptz DEFAULT now())
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r app_notify_prefs%ROWTYPE;
  h int;
BEGIN
  SELECT * INTO r FROM app_notify_prefs WHERE user_id = p_user;
  IF NOT FOUND THEN RETURN true; END IF;
  IF app_notify_category(p_kind) = ANY (r.muted) THEN RETURN false; END IF;
  IF r.quiet_from IS NOT NULL AND r.quiet_to IS NOT NULL AND r.quiet_from <> r.quiet_to THEN
    h := extract(hour FROM (p_at AT TIME ZONE 'UTC') + make_interval(mins => r.utc_offset_min))::int;
    IF r.quiet_from < r.quiet_to THEN
      IF h >= r.quiet_from AND h < r.quiet_to THEN RETURN false; END IF;
    ELSE -- wraps midnight, e.g. 22 -> 7
      IF h >= r.quiet_from OR h < r.quiet_to THEN RETURN false; END IF;
    END IF;
  END IF;
  RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.app_push_allowed(uuid, text, timestamptz) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_my_notify_prefs()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(
    (SELECT jsonb_build_object('muted', to_jsonb(muted), 'quiet_from', quiet_from, 'quiet_to', quiet_to, 'utc_offset_min', utc_offset_min)
       FROM app_notify_prefs WHERE user_id = auth.uid()),
    jsonb_build_object('muted', '[]'::jsonb, 'quiet_from', null, 'quiet_to', null, 'utc_offset_min', 60))
$$;

CREATE OR REPLACE FUNCTION public.app_set_notify_prefs(p_muted text[], p_quiet_from int, p_quiet_to int, p_utc_offset_min int)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_muted text[];
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  SELECT coalesce(array_agg(DISTINCT m), '{}') INTO v_muted
    FROM unnest(coalesce(p_muted, '{}')) m
   WHERE m IN ('chats','mentions','reminders','news','money');
  IF (p_quiet_from IS NULL) <> (p_quiet_to IS NULL) THEN RAISE EXCEPTION 'Set both quiet hours or neither'; END IF;
  INSERT INTO app_notify_prefs (user_id, muted, quiet_from, quiet_to, utc_offset_min, updated_at)
  VALUES (auth.uid(), v_muted, p_quiet_from, p_quiet_to, coalesce(p_utc_offset_min, 60), now())
  ON CONFLICT (user_id) DO UPDATE SET muted = EXCLUDED.muted, quiet_from = EXCLUDED.quiet_from, quiet_to = EXCLUDED.quiet_to,
    utc_offset_min = EXCLUDED.utc_offset_min, updated_at = now();
END $$;

REVOKE ALL ON FUNCTION public.app_my_notify_prefs(), public.app_set_notify_prefs(text[], int, int, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_my_notify_prefs(), public.app_set_notify_prefs(text[], int, int, int) TO authenticated;

-- Same push trigger as 20261203230000, plus the settings check.
CREATE OR REPLACE FUNCTION public.app_queue_push()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_url text;
  v_id bigint;
  v_nonce text;
BEGIN
  -- Never let push problems block the in-app alert itself.
  BEGIN
    IF COALESCE((SELECT value FROM app_settings WHERE key = 'push_enabled'), 'false'::jsonb) <> 'true'::jsonb THEN
      RETURN NEW;
    END IF;
    IF NOT app_push_allowed(NEW.user_id, NEW.kind) THEN
      RETURN NEW;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM app_device_tokens WHERE user_id = NEW.user_id) THEN
      RETURN NEW;
    END IF;
    SELECT value #>> '{}' INTO v_url FROM app_settings WHERE key = 'push_relay_url';
    IF v_url IS NULL THEN RETURN NEW; END IF;

    v_nonce := app_nonce();
    INSERT INTO app_push_outbox (notification_id, user_id, title, body, link, nonce)
    VALUES (NEW.id, NEW.user_id, left(NEW.title, 120), left(NEW.body, 400), NEW.link, v_nonce)
    RETURNING id INTO v_id;

    PERFORM net.http_post(
      url := v_url,
      headers := jsonb_build_object('Content-Type', 'application/json'),
      body := jsonb_build_object('id', v_id, 'nonce', v_nonce),
      timeout_milliseconds := 10000
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'app push not queued: %', SQLERRM;
  END;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.app_queue_push() FROM PUBLIC, anon, authenticated;
