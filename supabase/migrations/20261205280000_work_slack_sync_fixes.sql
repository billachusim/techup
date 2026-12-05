-- Tech Faculty Work: Slack copy fixes from the 5 Dec 2026 side-by-side audit (Bill).
--  1. Re-reading a recent Slack message replaced its files with Slack links again, wiping the copy in
--     TF Work storage. Files now keep their copied path (matched by Slack file id).
--  2. A message edited in Slack shows "(edited)" in TF Work, like Slack.
--  3. When Tech Faculty NG answers or reacts in Slack, that chat counts as read for the owner in
--     TF Work too (the desk answers in Slack, so TF showed chats as unread that were already handled).
--  4. The Slackbot DM ("Member": "@x joined via your invite link!") leaves the DM list.

-- Keep what TF Work already copied for each Slack file.
CREATE OR REPLACE FUNCTION public.app_slack_merge_attachments(p_old jsonb, p_new jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p_new IS NULL OR jsonb_typeof(p_new) <> 'array' THEN p_old
    WHEN p_old IS NULL OR jsonb_typeof(p_old) <> 'array' OR jsonb_array_length(p_old) = 0 THEN p_new
    ELSE coalesce((
      SELECT jsonb_agg(
               coalesce(
                 (SELECT o FROM jsonb_array_elements(p_old) o
                   WHERE coalesce(n->>'slack_file_id', '') <> ''
                     AND o->>'slack_file_id' = n->>'slack_file_id'
                     AND (coalesce(o->>'path', '') <> '' OR coalesce(o->>'copy_error', '') <> '')
                   LIMIT 1),
                 n)
               ORDER BY idx)
        FROM jsonb_array_elements(p_new) WITH ORDINALITY AS t(n, idx)), '[]'::jsonb)
  END
$$;
REVOKE ALL ON FUNCTION public.app_slack_merge_attachments(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_merge_attachments(jsonb, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.app_slack_import_messages(p_conv uuid, p_rows jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r jsonb; sp public.app_slack_people%ROWTYPE; root uuid; mid uuid; ch text; added int := 0; updated int := 0; skipped int := 0;
        owner uuid := public.app_work_owner_id(); owner_slack text; seen timestamptz; at timestamptz;
BEGIN
  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) > 500 THEN RAISE EXCEPTION 'Send an array of at most 500 rows'; END IF;
  SELECT coalesce(slack_channel_id, '') INTO ch FROM public.app_conversations WHERE id = p_conv;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unknown chat'; END IF;
  SELECT slack_user_id INTO owner_slack FROM public.app_slack_people WHERE user_id = owner LIMIT 1;
  owner_slack := coalesce(owner_slack, 'U05DRHRLT42');
  -- source_ref is '<slack channel>:<ts>', the same form the first mirror used for the lounges.
  FOR r IN SELECT * FROM jsonb_array_elements(p_rows) LOOP
    BEGIN
      IF coalesce(r->>'ts', '') = '' OR (coalesce(trim(r->>'body'), '') = '' AND coalesce(jsonb_array_length(r->'attachments'), 0) = 0) THEN
        skipped := skipped + 1; CONTINUE;
      END IF;
      at := to_timestamp((r->>'ts')::numeric);
      -- The owner wrote or reacted in Slack: the chat is read up to here.
      IF r->>'user' = owner_slack OR EXISTS (
           SELECT 1 FROM jsonb_array_elements(coalesce(r->'reactions', '[]'::jsonb)) x
            WHERE x->'users' ? owner_slack) THEN
        seen := greatest(coalesce(seen, at), at);
      END IF;
      sp := NULL; root := NULL;
      IF coalesce(r->>'user', '') <> '' THEN SELECT * INTO sp FROM public.app_slack_people WHERE slack_user_id = r->>'user'; END IF;
      IF coalesce(r->>'thread_ts', '') <> '' AND r->>'thread_ts' <> r->>'ts' THEN
        SELECT id INTO root FROM public.app_messages
         WHERE conversation_id = p_conv AND source = 'slack' AND source_ref = ch || ':' || (r->>'thread_ts') AND thread_root IS NULL;
        IF root IS NULL THEN skipped := skipped + 1; CONTINUE; END IF;
      END IF;
      UPDATE public.app_messages SET slack_reactions = coalesce(r->'reactions', '[]'::jsonb),
             edited_at = CASE WHEN coalesce(r->>'edited', '') <> '' AND body IS DISTINCT FROM coalesce(nullif(left(r->>'body', 4000), ''), body)
                              THEN to_timestamp((r->>'edited')::numeric) ELSE edited_at END,
             body = coalesce(nullif(left(r->>'body', 4000), ''), body),
             attachments = public.app_slack_merge_attachments(attachments, r->'attachments')
       WHERE conversation_id = p_conv AND source = 'slack' AND source_ref = ch || ':' || (r->>'ts')
      RETURNING id INTO mid;
      IF mid IS NOT NULL THEN updated := updated + 1; CONTINUE; END IF;
      INSERT INTO public.app_messages (conversation_id, sender_id, body, source, source_ref, author_label, created_at,
                                       thread_root, also_in_channel, slack_user_id, slack_reactions, attachments, edited_at)
      VALUES (p_conv, sp.user_id,
              left(coalesce(nullif(trim(r->>'body'), ''), '(file)'), 4000), 'slack', ch || ':' || (r->>'ts'),
              CASE WHEN sp.user_id IS NULL THEN left(coalesce(sp.name, nullif(r->>'label', ''), 'Slack member'), 80) END,
              at, root, coalesce((r->>'broadcast')::boolean, false),
              nullif(r->>'user', ''), coalesce(r->'reactions', '[]'::jsonb), coalesce(r->'attachments', '[]'::jsonb),
              CASE WHEN coalesce(r->>'edited', '') <> '' THEN to_timestamp((r->>'edited')::numeric) END);
      added := added + 1;
    EXCEPTION WHEN others THEN
      skipped := skipped + 1;
    END;
  END LOOP;
  IF seen IS NOT NULL AND owner IS NOT NULL THEN
    UPDATE public.app_conversation_members SET last_read_at = seen
     WHERE conversation_id = p_conv AND user_id = owner AND (last_read_at IS NULL OR last_read_at < seen);
  END IF;
  RETURN jsonb_build_object('added', added, 'updated', updated, 'skipped', skipped);
END $$;
REVOKE ALL ON FUNCTION public.app_slack_import_messages(uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_import_messages(uuid, jsonb) TO service_role;

-- One-time: chats the desk already answered or reacted to in Slack count as read up to that point.
WITH owner AS (SELECT public.app_work_owner_id() AS id),
seen AS (
  SELECT m.conversation_id, max(m.created_at) AS at
    FROM public.app_messages m
   WHERE m.source = 'slack' AND m.deleted_at IS NULL
     AND (m.slack_user_id = 'U05DRHRLT42'
          OR EXISTS (SELECT 1 FROM jsonb_array_elements(coalesce(m.slack_reactions, '[]'::jsonb)) x
                      WHERE x->'users' ? 'U05DRHRLT42'))
   GROUP BY m.conversation_id)
UPDATE public.app_conversation_members cm SET last_read_at = seen.at
  FROM seen, owner
 WHERE cm.conversation_id = seen.conversation_id AND cm.user_id = owner.id
   AND (cm.last_read_at IS NULL OR cm.last_read_at < seen.at);

-- The Slackbot DM is Slack's own notice feed, not a person: take it out of TF Work (kept, archived).
UPDATE public.app_conversations c SET archived_at = now()
 WHERE c.kind = 'direct' AND c.archived_at IS NULL AND c.slack_channel_id IS NOT NULL
   AND EXISTS (SELECT 1 FROM public.app_messages m WHERE m.conversation_id = c.id AND m.slack_user_id = 'USLACKBOT')
   AND NOT EXISTS (SELECT 1 FROM public.app_messages m
                    WHERE m.conversation_id = c.id AND m.deleted_at IS NULL
                      AND coalesce(m.slack_user_id, '') NOT IN ('USLACKBOT', 'U05DRHRLT42')
                      AND (m.slack_user_id IS NOT NULL OR m.sender_id IS DISTINCT FROM public.app_work_owner_id()));
