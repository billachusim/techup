-- TF Work: one name per person, the same as on Slack (Bill, 5 Dec 2026: "the name that they choose, or the name
-- that is existing on Slack ... there should be a mirror", and no full names, for a little anonymity).
-- app_work_name(user) is used for every name TF Work shows in lists, chats, DMs, members and people search:
--   1. a name they picked inside TF Work (app_work_names; set with app_work_set_name),
--   2. else their Slack display name, exactly as Slack shows it (e.g. "sommy"),
--   3. else only the first word of their website name (never the full name), else their email name.
-- Full names and emails stay visible to staff only, in the people search and profiles. Additive only.

CREATE TABLE IF NOT EXISTS public.app_work_names (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_work_names ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Read work names" ON public.app_work_names;
CREATE POLICY "Read work names" ON public.app_work_names FOR SELECT TO authenticated USING (true);

CREATE OR REPLACE FUNCTION public.app_work_name(p_user uuid)
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT coalesce(
    (SELECT n.name FROM public.app_work_names n WHERE n.user_id = p_user),
    (SELECT nullif(trim(sp.name), '') FROM public.app_slack_people sp
      WHERE sp.user_id = p_user AND NOT sp.deleted ORDER BY sp.updated_at DESC LIMIT 1),
    (SELECT coalesce(nullif(split_part(trim(p.name), ' ', 1), ''), nullif(split_part(p.email, '@', 1), ''))
       FROM public.profiles p WHERE p.id = p_user),
    'Member')
$$;

-- Loose name matching for search: "Somi" finds "sommy" (lower case, letters only, y as i, double letters as one).
CREATE OR REPLACE FUNCTION public.app_work_name_key(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT regexp_replace(translate(regexp_replace(lower(coalesce(p, '')), '[^a-z0-9]', '', 'g'), 'y', 'i'), '(.)\1+', '\1', 'g')
$$;

CREATE OR REPLACE FUNCTION public.app_work_set_name(p_name text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE n text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in first'; END IF;
  IF n = '' THEN DELETE FROM public.app_work_names WHERE user_id = auth.uid(); RETURN public.app_work_name(auth.uid()); END IF;
  IF char_length(n) NOT BETWEEN 2 AND 40 THEN RAISE EXCEPTION 'Use 2 to 40 characters'; END IF;
  INSERT INTO public.app_work_names (user_id, name) VALUES (auth.uid(), n)
  ON CONFLICT (user_id) DO UPDATE SET name = excluded.name, updated_at = now();
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.app_work_set_name(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_set_name(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.app_work_sidebar()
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
         WHEN c.kind = 'support' THEN public.app_work_name(c.owner_user_id)
           || ' · ' || CASE c.desk WHEN 'hr' THEN 'HR desk' WHEN 'accounts' THEN 'Accounts desk' WHEN 'gm' THEN 'GM desk'
                                   WHEN 'claire' THEN 'Claire desk' ELSE 'Support' END
         WHEN c.kind = 'submission' AND c.title IS NULL THEN public.app_work_name(c.owner_user_id) || ' · Task work'
         WHEN c.kind = 'direct' THEN coalesce(c.title,
           -- the other person's one TF Work name (their Slack display name, exactly as Slack shows it)
           (SELECT public.app_work_name(o.user_id) FROM public.app_conversation_members o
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
    -- A staff member looking at someone's desk chat they are not part of: like Slack, where the desk replied from
    -- the shared account and that marked the chat read, only the person's messages after the last reply count.
    SELECT max(x.created_at) AS replied_at FROM public.app_messages x
     WHERE me.user_id IS NULL AND c.kind = 'support' AND x.conversation_id = c.id AND x.deleted_at IS NULL
       AND x.thread_root IS NULL AND x.sender_id IS DISTINCT FROM c.owner_user_id
  ) dr ON true
  LEFT JOIN LATERAL (
    -- one pass over the chat's new messages for both numbers
    SELECT count(*) FILTER (WHERE m.thread_root IS NULL AND m.hidden_at IS NULL) AS unread,
           count(*) FILTER (WHERE u.uid = ANY (m.mentions) OR m.mention_all) AS mentions
      FROM public.app_messages m
     WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
       AND m.sender_id IS DISTINCT FROM u.uid
       AND m.created_at > coalesce(me.last_read_at, '-infinity')
       AND (me.user_id IS NOT NULL OR (m.sender_id = c.owner_user_id AND m.created_at > coalesce(dr.replied_at, '-infinity')))
  ) cnt ON true
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (u.staff AND c.kind = 'support'))
  ORDER BY c.kind = 'channel' DESC, lower(coalesce(c.slug, c.title, '')), c.last_message_at DESC NULLS LAST, c.id
$$;

CREATE OR REPLACE FUNCTION public.app_work_author(p_sender uuid, p_slack text, p_label text, p_desk text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object(
    'user_id', p_sender,
    'slack_user_id', coalesce(p_slack, sp.slack_user_id, sp2.slack_user_id),
    'name', CASE WHEN p_sender IS NOT NULL THEN public.app_work_name(p_sender)
                 ELSE coalesce(sp.name, p_label, coalesce(public.app_desk_label(p_desk), 'Tech Faculty')) END,
    'avatar', coalesce(sp.avatar_url, sp2.avatar_url),
    'is_staff', p_sender IS NULL OR public.is_staff(p_sender))
  FROM (SELECT 1) one
  LEFT JOIN public.app_slack_people sp ON sp.slack_user_id = p_slack
  LEFT JOIN LATERAL (SELECT slack_user_id, avatar_url FROM public.app_slack_people
                      WHERE user_id = p_sender AND p_sender IS NOT NULL AND NOT deleted ORDER BY updated_at DESC LIMIT 1) sp2 ON true
$$;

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
              WHERE h.uid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL
               AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
               AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = h.uid)
             ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1),
           (SELECT c.id FROM public.app_conversations c
              JOIN public.app_slack_channel_members scm ON scm.slack_channel_id = c.slack_channel_id
             WHERE h.sid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL AND scm.slack_user_id = h.sid
               AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
             ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1))
    FROM hits h
   WHERE auth.uid() IS NOT NULL
   ORDER BY h.joined DESC, lower(h.nm)
   LIMIT least(greatest(coalesce(p_limit, 20), 1), 50)
$$;

CREATE OR REPLACE FUNCTION public.app_work_channel_members(p_conv uuid, p_search text DEFAULT NULL, p_limit integer DEFAULT 100, p_offset integer DEFAULT 0)
RETURNS TABLE (user_id uuid, slack_user_id text, name text, title text, avatar text, role text, has_account boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE sc text;
BEGIN
  IF NOT (public.is_staff(auth.uid()) OR public.app_is_member(p_conv)) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  SELECT slack_channel_id INTO sc FROM public.app_conversations WHERE id = p_conv;
  RETURN QUERY
  SELECT * FROM (
    SELECT m.user_id, sp.slack_user_id, public.app_work_name(m.user_id), sp.title, sp.avatar_url, m.role, true
      FROM public.app_conversation_members m
      LEFT JOIN LATERAL (SELECT * FROM public.app_slack_people x WHERE x.user_id = m.user_id
                          ORDER BY x.deleted, x.updated_at DESC LIMIT 1) sp ON true
     WHERE m.conversation_id = p_conv
    UNION ALL
    SELECT NULL::uuid, sp.slack_user_id, sp.name, sp.title, sp.avatar_url, 'member', false
      FROM public.app_slack_channel_members s JOIN public.app_slack_people sp ON sp.slack_user_id = s.slack_user_id
     WHERE sc IS NOT NULL AND s.slack_channel_id = sc AND sp.user_id IS NULL AND NOT sp.is_bot AND NOT sp.deleted
  ) all_members(user_id, slack_user_id, name, title, avatar, role, has_account)
  WHERE p_search IS NULL OR strpos(public.app_work_name_key(all_members.name), public.app_work_name_key(p_search)) > 0
  ORDER BY lower(all_members.name)
  LIMIT least(greatest(coalesce(p_limit, 100), 1), 500) OFFSET greatest(coalesce(p_offset, 0), 0);
END $$;

-- A person's profile card, like Slack's: the TF Work name on top, then their full name and title (as Slack shows them),
-- their photo, and the email for staff. Takes a website account id or a Slack member id.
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
           WHERE w.uid IS NOT NULL AND c.kind = 'direct' AND c.title IS NULL
             AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = auth.uid())
             AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = w.uid)
           ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1),
         EXISTS (SELECT 1 FROM public.app_work_names n WHERE n.user_id = w.uid)
    FROM who w
   WHERE auth.uid() IS NOT NULL AND (w.uid IS NOT NULL OR EXISTS (SELECT 1 FROM sp))
$$;
REVOKE ALL ON FUNCTION public.app_work_person(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_person(uuid, text) TO authenticated;
