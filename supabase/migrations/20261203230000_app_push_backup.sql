-- Tech Faculty app: phone push notifications (Firebase Cloud Messaging) and a
-- nightly backup of the database to Firebase / Google Cloud Storage.
--
-- Supabase stays the main database. No key is shared with Firebase:
-- every push and every backup run gets a one-time random nonce made here.
-- Supabase posts {id, nonce} to the Firebase function, and the function calls
-- back into the RPCs below with that nonce to read exactly that one job.
-- A nonce works only for its own job and only for a short time.
--
-- Additive only. Needs 20261203210000_app_messaging.sql first.

CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

-- Where the Firebase functions live (public URLs, not secrets).
INSERT INTO public.app_settings (key, value) VALUES
  ('push_relay_url', to_jsonb('https://europe-west1-tech-faculty.cloudfunctions.net/pushRelay'::text)),
  ('backup_relay_url', to_jsonb('https://europe-west1-tech-faculty.cloudfunctions.net/backupRelay'::text)),
  ('push_enabled', 'true'::jsonb)
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION public.app_nonce()
RETURNS text LANGUAGE sql VOLATILE SET search_path = public AS $$
  SELECT replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
$$;
REVOKE ALL ON FUNCTION public.app_nonce() FROM PUBLIC, anon, authenticated;

-- ---------- Push ----------
CREATE TABLE IF NOT EXISTS public.app_push_outbox (
  id bigserial PRIMARY KEY,
  notification_id uuid REFERENCES public.app_notifications(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  link text,
  nonce text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  claimed_at timestamptz,
  done_at timestamptz,
  sent_count int,
  failed_count int
);
CREATE INDEX IF NOT EXISTS app_push_outbox_created_idx ON public.app_push_outbox (created_at);
ALTER TABLE public.app_push_outbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app push outbox staff read" ON public.app_push_outbox FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));
GRANT SELECT ON public.app_push_outbox TO authenticated;
-- No client writes: rows come only from the trigger below.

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

DROP TRIGGER IF EXISTS app_notifications_push ON public.app_notifications;
CREATE TRIGGER app_notifications_push AFTER INSERT ON public.app_notifications
  FOR EACH ROW EXECUTE FUNCTION public.app_queue_push();

-- Called by the Firebase function with the job's nonce. Works once, within 10 minutes.
CREATE OR REPLACE FUNCTION public.app_push_claim(p_id bigint, p_nonce text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r app_push_outbox%ROWTYPE;
  v_unread int;
BEGIN
  UPDATE app_push_outbox SET claimed_at = now()
   WHERE id = p_id AND nonce = p_nonce AND claimed_at IS NULL
     AND created_at > now() - interval '10 minutes'
  RETURNING * INTO r;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT count(*) INTO v_unread FROM app_notifications WHERE user_id = r.user_id AND read_at IS NULL;
  RETURN jsonb_build_object(
    'title', r.title,
    'body', r.body,
    'link', r.link,
    'badge', v_unread,
    'tokens', COALESCE((SELECT jsonb_agg(jsonb_build_object('token', token, 'platform', platform))
                          FROM app_device_tokens WHERE user_id = r.user_id), '[]'::jsonb)
  );
END $$;

-- Reports the result and removes tokens FCM says are dead (app removed, etc.).
CREATE OR REPLACE FUNCTION public.app_push_done(p_id bigint, p_nonce text, p_sent int, p_bad_tokens text[])
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r app_push_outbox%ROWTYPE;
BEGIN
  UPDATE app_push_outbox
     SET done_at = now(), sent_count = p_sent, failed_count = COALESCE(array_length(p_bad_tokens, 1), 0)
   WHERE id = p_id AND nonce = p_nonce AND claimed_at IS NOT NULL AND done_at IS NULL
  RETURNING * INTO r;
  IF NOT FOUND THEN RETURN; END IF;
  IF p_sent > 0 AND r.notification_id IS NOT NULL THEN
    UPDATE app_notifications SET pushed_at = now() WHERE id = r.notification_id;
  END IF;
  IF p_bad_tokens IS NOT NULL THEN
    DELETE FROM app_device_tokens WHERE user_id = r.user_id AND token = ANY (p_bad_tokens);
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.app_push_claim(bigint, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_push_done(bigint, text, int, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.app_push_claim(bigint, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_push_done(bigint, text, int, text[]) TO anon, authenticated;

-- ---------- Nightly backup ----------
CREATE TABLE IF NOT EXISTS public.app_backup_runs (
  id bigserial PRIMARY KEY,
  nonce text NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz,
  summary jsonb
);
ALTER TABLE public.app_backup_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "app backup runs staff read" ON public.app_backup_runs FOR SELECT TO authenticated
  USING (public.is_staff(auth.uid()));
GRANT SELECT (id, started_at, finished_at, summary) ON public.app_backup_runs TO authenticated;

-- Tables never copied out (secrets and the backup/push plumbing itself).
CREATE OR REPLACE FUNCTION public.app_backup_skip(p_table text)
RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
  SELECT p_table IN ('cron_secrets', 'app_device_tokens', 'app_push_outbox', 'app_backup_runs');
$$;

CREATE OR REPLACE FUNCTION public.app_backup_valid(p_run bigint, p_nonce text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM app_backup_runs
                  WHERE id = p_run AND nonce = p_nonce AND finished_at IS NULL
                    AND started_at > now() - interval '3 hours');
$$;
REVOKE ALL ON FUNCTION public.app_backup_valid(bigint, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.app_backup_start()
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_url text;
  v_id bigint;
  v_nonce text := app_nonce();
BEGIN
  SELECT value #>> '{}' INTO v_url FROM app_settings WHERE key = 'backup_relay_url';
  IF v_url IS NULL THEN RETURN NULL; END IF;
  INSERT INTO app_backup_runs (nonce) VALUES (v_nonce) RETURNING id INTO v_id;
  PERFORM net.http_post(
    url := v_url,
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object('run', v_id, 'nonce', v_nonce),
    timeout_milliseconds := 10000
  );
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.app_backup_start() FROM PUBLIC, anon, authenticated;

-- Lists the tables to copy with their row counts.
CREATE OR REPLACE FUNCTION public.app_backup_tables(p_run bigint, p_nonce text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t record;
  v_count bigint;
  v_out jsonb := '[]'::jsonb;
BEGIN
  IF NOT app_backup_valid(p_run, p_nonce) THEN RETURN NULL; END IF;
  FOR t IN SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
            ORDER BY table_name LOOP
    CONTINUE WHEN app_backup_skip(t.table_name);
    EXECUTE format('SELECT count(*) FROM public.%I', t.table_name) INTO v_count;
    v_out := v_out || jsonb_build_object('table', t.table_name, 'rows', v_count);
  END LOOP;
  RETURN v_out;
END $$;

-- One page of rows from one table, as JSON.
CREATE OR REPLACE FUNCTION public.app_backup_chunk(p_run bigint, p_nonce text, p_table text, p_offset int, p_limit int)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_rows jsonb;
BEGIN
  IF NOT app_backup_valid(p_run, p_nonce) THEN RETURN NULL; END IF;
  IF app_backup_skip(p_table) OR NOT EXISTS (
      SELECT 1 FROM information_schema.tables
       WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name = p_table) THEN
    RAISE EXCEPTION 'Unknown table';
  END IF;
  EXECUTE format(
    'SELECT COALESCE(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) FROM (SELECT * FROM public.%I ORDER BY 1 OFFSET %s LIMIT %s) x',
    p_table, GREATEST(p_offset, 0), LEAST(GREATEST(p_limit, 1), 2000))
  INTO v_rows;
  RETURN v_rows;
END $$;

CREATE OR REPLACE FUNCTION public.app_backup_finish(p_run bigint, p_nonce text, p_summary jsonb)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE app_backup_runs SET finished_at = now(), summary = p_summary
   WHERE id = p_run AND nonce = p_nonce AND finished_at IS NULL;
END $$;

REVOKE ALL ON FUNCTION public.app_backup_tables(bigint, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_backup_chunk(bigint, text, text, int, int) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.app_backup_finish(bigint, text, jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.app_backup_tables(bigint, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_backup_chunk(bigint, text, text, int, int) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_backup_finish(bigint, text, jsonb) TO anon, authenticated;

-- Every night at 01:20 UTC (02:20 Lagos).
SELECT cron.unschedule('app-nightly-backup') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'app-nightly-backup');
SELECT cron.schedule('app-nightly-backup', '20 1 * * *', $$ SELECT public.app_backup_start(); $$);

-- Old push jobs are not needed after a month.
SELECT cron.unschedule('app-push-outbox-clean') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'app-push-outbox-clean');
SELECT cron.schedule('app-push-outbox-clean', '35 2 * * *',
  $$ DELETE FROM public.app_push_outbox WHERE created_at < now() - interval '30 days'; $$);
