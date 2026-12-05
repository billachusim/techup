-- TF Work: one DM per person, like Slack (Bill, 5 Dec 2026 audit: ~186 people showed 2-7 times in the owner's DMs).
-- Cause: the Slack copy filed the Tech Faculty bot's own Slack DMs (welcome DMs) as the owner's DMs, next to the
-- owner's real DM with the same person, and new chats picked one 【4:0†source】of them at random. This merges every set of
-- one-to-one DMs between the same two people into the one with the most history (messages are moved, nothing is
-- deleted; the emptied copies are archived and point to the kept one). It also moves Slackbot and Slack app DMs
-- (e.g. "Member" with Slack's "joined via your invitation link" notices) out of the DM list by archiving them.
-- Anything still sent to an old copy lands in the kept DM. Additive and re-runnable.

ALTER TABLE public.app_conversations ADD COLUMN IF NOT EXISTS merged_into uuid REFERENCES public.app_conversations(id) ON DELETE SET NULL;

CREATE OR REPLACE FUNCTION public.app_work_merge_duplicate_dms()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r record; merged int := 0; apps int := 0;
BEGIN
  -- 1. Slackbot / Slack app DMs: only Slack bots on the other side and no TF Work account.
  WITH a AS (
    SELECT c.id FROM public.app_conversations c
     WHERE c.kind = 'direct' AND c.title IS NULL AND c.archived_at IS NULL AND c.slack_channel_id IS NOT NULL
       AND (SELECT count(*) FROM public.app_conversation_members x WHERE x.conversation_id = c.id) <= 1
       AND EXISTS (SELECT 1 FROM public.app_slack_channel_members s WHERE s.slack_channel_id = c.slack_channel_id
                    AND (s.slack_user_id = 'USLACKBOT' OR EXISTS (SELECT 1 FROM public.app_slack_people p WHERE p.slack_user_id = s.slack_user_id AND p.is_bot)))
       AND NOT EXISTS (SELECT 1 FROM public.app_slack_channel_members s
                        LEFT JOIN public.app_slack_people p ON p.slack_user_id = s.slack_user_id
                        WHERE s.slack_channel_id = c.slack_channel_id AND s.slack_user_id <> 'USLACKBOT'
                          AND NOT coalesce(p.is_bot, false) AND p.user_id IS DISTINCT FROM c.created_by)
  )
  UPDATE public.app_conversations c SET archived_at = now() FROM a WHERE c.id = a.id;
  GET DIAGNOSTICS apps = ROW_COUNT;

  -- 2. Duplicate one-to-one DMs between the same two people (or the same person and a Slack member with no account).
  FOR r IN
    WITH d AS (
      SELECT c.id, c.created_at,
             (SELECT string_agg(m.user_id::text, ',' ORDER BY m.user_id) FROM public.app_conversation_members m WHERE m.conversation_id = c.id) AS who,
             (SELECT count(*) FROM public.app_conversation_members m WHERE m.conversation_id = c.id) AS nmem,
             (SELECT min(s.slack_user_id) FROM public.app_slack_channel_members s
                JOIN public.app_slack_people p ON p.slack_user_id = s.slack_user_id
               WHERE s.slack_channel_id = c.slack_channel_id AND p.user_id IS NULL AND NOT p.is_bot) AS loose_slack,
             (SELECT count(*) FROM public.app_messages m WHERE m.conversation_id = c.id) AS n
        FROM public.app_conversations c
       WHERE c.kind = 'direct' AND c.title IS NULL AND c.archived_at IS NULL AND c.merged_into IS NULL
    ), k AS (
      SELECT d.*, CASE WHEN nmem = 2 THEN who WHEN nmem = 1 AND loose_slack IS NOT NULL THEN who || '|' || loose_slack END AS pair
        FROM d
    ), ranked AS (
      SELECT id, pair, first_value(id) OVER (PARTITION BY pair ORDER BY n DESC, created_at) AS keep
        FROM k WHERE pair IS NOT NULL
    )
    SELECT id, keep FROM ranked WHERE id <> keep
  LOOP
    UPDATE public.app_messages SET conversation_id = r.keep WHERE conversation_id = r.id;
    -- the kept DM is read as far as either copy was
    UPDATE public.app_conversation_members k SET last_read_at = greatest(k.last_read_at, o.last_read_at)
      FROM public.app_conversation_members o
     WHERE k.conversation_id = r.keep AND o.conversation_id = r.id AND o.user_id = k.user_id;
    UPDATE public.app_conversations SET archived_at = now(), merged_into = r.keep WHERE id = r.id;
    merged := merged + 1;
  END LOOP;

  -- 3. Kept DMs show their real latest message.
  UPDATE public.app_conversations c
     SET last_message_at = x.at, last_message_preview = left(x.body, 140)
    FROM (SELECT DISTINCT ON (m.conversation_id) m.conversation_id, m.created_at AS at, m.body
            FROM public.app_messages m
           WHERE m.deleted_at IS NULL AND m.thread_root IS NULL
             AND m.conversation_id IN (SELECT merged_into FROM public.app_conversations WHERE merged_into IS NOT NULL)
           ORDER BY m.conversation_id, m.created_at DESC) x
   WHERE c.id = x.conversation_id;

  RETURN jsonb_build_object('merged', merged, 'app_dms_archived', apps);
END $$;
REVOKE ALL ON FUNCTION public.app_work_merge_duplicate_dms() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_work_merge_duplicate_dms() TO service_role;

-- Anything still written to a merged copy (an open tab, a desk) goes to the kept DM. Slack copies are left alone:
-- the Slack import below already resolves to the kept DM, so its duplicate check sees the moved messages.
CREATE OR REPLACE FUNCTION public.app_redirect_merged_dm()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t uuid;
BEGIN
  SELECT merged_into INTO t FROM public.app_conversations WHERE id = NEW.conversation_id;
  IF t IS NOT NULL THEN NEW.conversation_id := t; END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS app_redirect_merged_dm ON public.app_messages;
CREATE TRIGGER app_redirect_merged_dm BEFORE INSERT ON public.app_messages
  FOR EACH ROW EXECUTE FUNCTION public.app_redirect_merged_dm();

-- The Slack copy resolves a Slack DM id to the kept DM.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'app_slack_import_dm_base') THEN
    ALTER FUNCTION public.app_slack_import_dm(jsonb) RENAME TO app_slack_import_dm_base;
  END IF;
END $$;
CREATE OR REPLACE FUNCTION public.app_slack_import_dm(p jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid := public.app_slack_import_dm_base(p);
BEGIN
  RETURN coalesce((SELECT merged_into FROM public.app_conversations WHERE id = cid), cid);
END $$;
REVOKE ALL ON FUNCTION public.app_slack_import_dm(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_import_dm(jsonb) TO service_role;
REVOKE ALL ON FUNCTION public.app_slack_import_dm_base(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_import_dm_base(jsonb) TO service_role;

-- New and reopened DMs always pick the one live DM, never an archived copy.
CREATE OR REPLACE FUNCTION public.app_start_direct(p_user uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF p_user = auth.uid() THEN RAISE EXCEPTION 'Pick someone else'; END IF;
  IF NOT public.is_staff(auth.uid()) THEN
    IF public.app_is_banned(auth.uid()) THEN RAISE EXCEPTION 'You can''t start chats right now'; END IF;
    IF NOT public.is_staff(p_user) AND NOT coalesce((SELECT (value)::text::boolean FROM public.app_settings WHERE key = 'member_chats_enabled'), false) THEN
      RAISE EXCEPTION 'Private chats between members are not available yet. You can chat with the Tech Faculty team and in channels.';
    END IF;
    IF EXISTS (SELECT 1 FROM public.app_user_blocks WHERE (blocker_id = p_user AND blocked_id = auth.uid()) OR (blocker_id = auth.uid() AND blocked_id = p_user)) THEN
      RAISE EXCEPTION 'You can''t chat with this person';
    END IF;
  END IF;
  SELECT c.id INTO cid FROM public.app_conversations c
   WHERE c.kind = 'direct' AND c.archived_at IS NULL AND c.title IS NULL
     AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
     AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = p_user)
   ORDER BY c.last_message_at DESC NULLS LAST
   LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, created_by) VALUES ('direct', auth.uid()) RETURNING id INTO cid;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
    VALUES (cid, auth.uid(), CASE WHEN public.is_staff(auth.uid()) THEN 'moderator' ELSE 'member' END),
           (cid, p_user, CASE WHEN public.is_staff(p_user) THEN 'moderator' ELSE 'member' END);
  END IF;
  RETURN cid;
END $$;

CREATE OR REPLACE FUNCTION public.app_work_api_direct(p_sender uuid, p_user uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid;
BEGIN
  IF p_sender IS NULL OR p_user IS NULL OR p_sender = p_user THEN RAISE EXCEPTION 'Pick someone else'; END IF;
  SELECT c.id INTO cid FROM public.app_conversations c
   WHERE c.kind = 'direct' AND c.archived_at IS NULL
     AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = p_sender)
     AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = p_user)
     AND (SELECT count(*) FROM public.app_conversation_members x WHERE x.conversation_id = c.id) = 2
   ORDER BY c.last_message_at DESC NULLS LAST
   LIMIT 1;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, created_by, is_private) VALUES ('direct', p_sender, true) RETURNING id INTO cid;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
    VALUES (cid, p_sender, 'moderator', now()),
           (cid, p_user, CASE WHEN public.is_staff(p_user) THEN 'moderator' ELSE 'member' END, now());
  END IF;
  RETURN cid;
END $$;

CREATE OR REPLACE FUNCTION public.app_work_people(p_query text, p_limit integer DEFAULT 20)
RETURNS TABLE (user_id uuid, slack_user_id text, name text, email text, avatar text, joined boolean, dm_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH q AS (SELECT trim(coalesce(p_query, '')) AS t, public.app_work_name_key(p_query) AS k,
                    coalesce(public.is_staff(auth.uid()), false) AS staff),
  hits AS (
    SELECT p.id AS uid, sp.slack_user_id AS sid, public.app_work_name(p.id) AS nm,
           p.email AS em, sp.avatar_url AS av, true AS joined
      FROM public.profiles p
      LEFT JOIN LATERAL (SELECT s.slack_user_id, s.avatar_url FROM public.app_slack_people s
                          WHERE s.user_id = p.id ORDER BY s.deleted, s.updated_at DESC LIMIT 1) sp ON true, q
     WHERE char_length(q.t) >= 2
       AND (strpos(public.app_work_name_key(public.app_work_name(p.id)), q.k) > 0
            OR p.name ILIKE '%' || q.t || '%' OR (q.staff AND p.email ILIKE '%' || q.t || '%'))
    UNION ALL
    SELECT NULL, s.slack_user_id, s.name, s.email, s.avatar_url, false
      FROM public.app_slack_people s, q
     WHERE char_length(q.t) >= 2 AND s.user_id IS NULL AND NOT s.is_bot AND NOT s.deleted
       AND (strpos(public.app_work_name_key(s.name), q.k) > 0
            OR s.real_name ILIKE '%' || q.t || '%' OR (q.staff AND s.email ILIKE '%' || q.t || '%'))
  )
  SELECT h.uid, h.sid, h.nm,
         CASE WHEN public.is_staff(auth.uid()) THEN h.em END,
         h.av, h.joined,
         coalesce(
           (SELECT c.id FROM public.app_conversations c
             WHERE h.uid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL AND c.archived_at IS NULL
               AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
               AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = h.uid)
             ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1),
           (SELECT c.id FROM public.app_conversations c
              JOIN public.app_slack_channel_members scm ON scm.slack_channel_id = c.slack_channel_id
              WHERE h.sid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL AND c.archived_at IS NULL AND scm.slack_user_id = h.sid
               AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
             ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1))
    FROM hits h
   WHERE auth.uid() IS NOT NULL
   ORDER BY h.joined DESC, lower(h.nm)
   LIMIT least(greatest(coalesce(p_limit, 20), 1), 50)
$$;

CREATE OR REPLACE FUNCTION public.app_work_person(p_user uuid DEFAULT NULL, p_slack text DEFAULT NULL)
RETURNS TABLE (user_id uuid, slack_user_id text, name text, full_name text, title text, avatar text, email text,
               is_staff boolean, on_work boolean, dm_id uuid, name_set boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH sp AS (
    SELECT s.* FROM public.app_slack_people s
     WHERE (p_slack IS NOT NULL AND s.slack_user_id = p_slack)
        OR (p_slack IS NULL AND p_user IS NOT NULL AND s.user_id = p_user)
     ORDER BY s.deleted, s.updated_at DESC LIMIT 1),
  who AS (SELECT coalesce(p_user, (SELECT sp.user_id FROM sp)) AS uid)
  SELECT w.uid, (SELECT sp.slack_user_id FROM sp),
         CASE WHEN w.uid IS NOT NULL THEN public.app_work_name(w.uid) ELSE (SELECT sp.name FROM sp) END,
         coalesce((SELECT nullif(sp.real_name, '') FROM sp), (SELECT nullif(trim(p.name), '') FROM public.profiles p WHERE p.id = w.uid)),
         (SELECT nullif(sp.title, '') FROM sp),
         (SELECT sp.avatar_url FROM sp),
         CASE WHEN public.is_staff(auth.uid())
              THEN coalesce((SELECT p.email FROM public.profiles p WHERE p.id = w.uid), (SELECT sp.email FROM sp)) END,
         w.uid IS NOT NULL AND coalesce(public.is_staff(w.uid), false),
         w.uid IS NOT NULL,
         (SELECT c.id FROM public.app_conversations c
           WHERE w.uid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL AND c.archived_at IS NULL
              AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
             AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = w.uid)
           ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1),
         EXISTS (SELECT 1 FROM public.app_work_names n WHERE n.user_id = w.uid)
    FROM who w
   WHERE auth.uid() IS NOT NULL AND (w.uid IS NOT NULL OR EXISTS (SELECT 1 FROM sp))
$$;

SELECT public.app_work_merge_duplicate_dms();