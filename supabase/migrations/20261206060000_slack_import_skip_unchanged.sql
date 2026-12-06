-- Run credits (6 Dec 2026): Lovable Run usage doubled on 5 Dec (17.1 vs 8.5 a day), mostly Realtime
-- (0.24 -> 3.25) and Network. The Slack mirror re-reads busy chats every 3 minutes and this function
-- UPDATEd every re-read message even when nothing changed, so each run sent a live update for every
-- message to every open TF Work tab, and each tab refetched. Now a row is only written when its
-- reactions, text or files actually changed.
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
         AND (slack_reactions IS DISTINCT FROM coalesce(r->'reactions', '[]'::jsonb)
              OR body IS DISTINCT FROM coalesce(nullif(left(r->>'body', 4000), ''), body)
              OR attachments IS DISTINCT FROM public.app_slack_merge_attachments(attachments, r->'attachments'))
      RETURNING id INTO mid;
      IF mid IS NOT NULL THEN updated := updated + 1; CONTINUE; END IF;
      -- Already copied and nothing changed: leave the row alone (no write, no live update to every open TF Work tab).
      IF EXISTS (SELECT 1 FROM public.app_messages
                  WHERE conversation_id = p_conv AND source = 'slack' AND source_ref = ch || ':' || (r->>'ts')) THEN
        skipped := skipped + 1; CONTINUE;
      END IF;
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
