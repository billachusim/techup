-- TF Work speed-up, step 1 of 2 (5 Dec 2026). The live sidebar takes ~3.3 s a call: for each chat it re-checks
-- the caller's staff/ban/rules status inside app_can_post(), and counts unread and mentions in two passes.
-- Step 1 only ADDS a faster copy (app_work_sidebar_v2) and an owner-only check that compares it with the live
-- one for a given user. Nothing the app calls changes here. Step 2 swaps the live function once results match.

CREATE OR REPLACE FUNCTION public.app_work_sidebar_v2()
RETURNS TABLE (id uuid, kind text, name text, is_private boolean, topic text, unread integer, mentions integer,
               last_message_at timestamptz, last_message_preview text, muted boolean, can_post boolean, desk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH u AS MATERIALIZED (
    -- caller-wide facts, worked out once instead of once per chat
    SELECT auth.uid() AS uid,
           coalesce(public.is_staff(auth.uid()), false) AS staff,
           public.app_is_banned(auth.uid()) AS banned,
           EXISTS (SELECT 1 FROM public.app_rules_accepted r WHERE r.user_id = auth.uid()) AS rules
  )
  SELECT c.id, c.kind,
    CASE WHEN c.kind = 'channel' THEN coalesce(c.slug, c.title)
         WHEN c.kind = 'support' AND c.owner_user_id = u.uid THEN coalesce(public.app_desk_label(c.desk), 'Tech Faculty support')
         WHEN c.kind = 'support' THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member')
           || ' · ' || CASE c.desk WHEN 'hr' THEN 'HR desk' WHEN 'accounts' THEN 'Accounts desk' WHEN 'gm' THEN 'GM desk'
                                   WHEN 'claire' THEN 'Claire desk' ELSE 'Support' END
         WHEN c.kind = 'submission' AND c.title IS NULL THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member') || ' · Task work'
         WHEN c.kind = 'direct' THEN coalesce(c.title,
           (SELECT nullif(p.name, '') FROM public.app_conversation_members o
              LEFT JOIN public.profiles p ON p.id = o.user_id
             WHERE o.conversation_id = c.id AND o.user_id <> u.uid LIMIT 1),
           (SELECT sp.name FROM public.app_slack_channel_members scm
              JOIN public.app_slack_people sp ON sp.slack_user_id = scm.slack_user_id
             WHERE c.slack_channel_id IS NOT NULL AND scm.slack_channel_id = c.slack_channel_id
               AND sp.user_id IS DISTINCT FROM u.uid AND sp.user_id IS DISTINCT FROM c.created_by LIMIT 1),
           'Member')
         ELSE c.title END,
    c.is_private, c.topic,
    coalesce(cnt.unread, 0)::int, coalesce(cnt.mentions, 0)::int,
    c.last_message_at, c.last_message_preview, coalesce(me.muted, false),
    -- same rule as app_can_post(c.id); the chat is already known to be unarchived and the caller's membership row is "me"
    coalesce(u.uid IS NOT NULL AND NOT u.banned AND (u.staff OR u.rules) AND c.kind <> 'app'
             AND (u.staff OR (me.user_id IS NOT NULL AND (NOT c.staff_only_posting OR me.role = 'moderator'))), false),
    c.desk
  FROM u
  CROSS JOIN public.app_conversations c
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = u.uid
  LEFT JOIN LATERAL (
    -- one pass over the chat's new messages for both numbers
    SELECT count(*) FILTER (WHERE m.thread_root IS NULL AND m.hidden_at IS NULL) AS unread,
           count(*) FILTER (WHERE u.uid = ANY (m.mentions) OR m.mention_all) AS mentions
      FROM public.app_messages m
     WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
       AND m.sender_id IS DISTINCT FROM u.uid AND m.created_at > coalesce(me.last_read_at, '-infinity')
  ) cnt ON true
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (u.staff AND c.kind = 'support'))
  ORDER BY c.kind = 'channel' DESC, lower(coalesce(c.slug, c.title, '')), c.last_message_at DESC NULLS LAST
$$;

CREATE OR REPLACE FUNCTION public.app_work_home_counts_v2()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH s AS MATERIALIZED (SELECT x.unread, x.muted FROM public.app_work_sidebar_v2() x)
  SELECT jsonb_build_object(
    'catch_up', (SELECT count(*) FROM s WHERE s.unread > 0 AND NOT s.muted),
    'catch_up_messages', (SELECT coalesce(sum(s.unread), 0) FROM s WHERE NOT s.muted),
    'threads', (SELECT count(*) FROM public.app_my_threads() t WHERE t.unread),
    'todos', (SELECT count(*) FROM public.app_saved_messages sm WHERE sm.user_id = auth.uid()),
    'activity', (SELECT count(*) FROM public.app_notifications n WHERE n.user_id = auth.uid() AND n.read_at IS NULL),
    'huddles', 0)
$$;

-- Owner-only check: runs old and new as p_user and reports timings and any difference.
CREATE OR REPLACE FUNCTION public.app_work_sidebar_check(p_user uuid)
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE t0 timestamptz; t_old numeric; t_new numeric; t_hold numeric; t_hnew numeric;
        n_old int; n_new int; only_old int; only_new int; same_order boolean; h_old jsonb; h_new jsonb;
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', p_user::text, true);
  CREATE TEMP TABLE IF NOT EXISTS _sb_old ON COMMIT DROP AS SELECT * FROM public.app_work_sidebar() WITH ORDINALITY AS t LIMIT 0;
  CREATE TEMP TABLE IF NOT EXISTS _sb_new ON COMMIT DROP AS SELECT * FROM public.app_work_sidebar_v2() WITH ORDINALITY AS t LIMIT 0;
  TRUNCATE _sb_old; TRUNCATE _sb_new;
  t0 := clock_timestamp(); INSERT INTO _sb_old SELECT * FROM public.app_work_sidebar() WITH ORDINALITY;
  t_old := extract(epoch FROM clock_timestamp() - t0) * 1000;
  t0 := clock_timestamp(); INSERT INTO _sb_new SELECT * FROM public.app_work_sidebar_v2() WITH ORDINALITY;
  t_new := extract(epoch FROM clock_timestamp() - t0) * 1000;
  t0 := clock_timestamp(); h_old := public.app_work_home_counts(); t_hold := extract(epoch FROM clock_timestamp() - t0) * 1000;
  t0 := clock_timestamp(); h_new := public.app_work_home_counts_v2(); t_hnew := extract(epoch FROM clock_timestamp() - t0) * 1000;
  SELECT count(*) INTO n_old FROM _sb_old;
  SELECT count(*) INTO n_new FROM _sb_new;
  SELECT count(*) INTO only_old FROM (SELECT id, kind, name, is_private, topic, unread, mentions, last_message_at, last_message_preview, muted, can_post, desk FROM _sb_old
                                       EXCEPT ALL
                                       SELECT id, kind, name, is_private, topic, unread, mentions, last_message_at, last_message_preview, muted, can_post, desk FROM _sb_new) d;
  SELECT count(*) INTO only_new FROM (SELECT id, kind, name, is_private, topic, unread, mentions, last_message_at, last_message_preview, muted, can_post, desk FROM _sb_new
                                       EXCEPT ALL
                                       SELECT id, kind, name, is_private, topic, unread, mentions, last_message_at, last_message_preview, muted, can_post, desk FROM _sb_old) d;
  SELECT coalesce(array_agg(o.id ORDER BY o.ordinality), '{}') = coalesce((SELECT array_agg(n.id ORDER BY n.ordinality) FROM _sb_new n), '{}')
    INTO same_order FROM _sb_old o;
  RETURN jsonb_build_object('rows_old', n_old, 'rows_new', n_new, 'only_in_old', only_old, 'only_in_new', only_new,
    'same_order', same_order, 'sidebar_ms_old', round(t_old), 'sidebar_ms_new', round(t_new),
    'home_counts_same', h_old = h_new, 'home_ms_old', round(t_hold), 'home_ms_new', round(t_hnew));
END $$;

REVOKE ALL ON FUNCTION public.app_work_sidebar_v2(), public.app_work_home_counts_v2(), public.app_work_sidebar_check(uuid) FROM PUBLIC, anon, authenticated;
