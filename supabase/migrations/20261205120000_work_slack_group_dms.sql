-- Tech Faculty Work: Slack group DMs (mpim) become Work group DMs too.
-- app_slack_import_dm now also takes {id, members: [slack ids]} for a group DM.
CREATE OR REPLACE FUNCTION public.app_slack_import_dm(p jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; sid text := p->>'id'; other text := p->>'user'; owner uuid := public.app_work_owner_id();
        other_uid uuid; owner_slack text; grp boolean := jsonb_typeof(p->'members') = 'array'; ttl text;
BEGIN
  IF coalesce(sid, '') = '' OR (NOT grp AND coalesce(other, '') = '') THEN RAISE EXCEPTION 'DM id or person missing'; END IF;
  IF owner IS NULL THEN RAISE EXCEPTION 'Workspace owner account not found'; END IF;
  SELECT slack_user_id INTO owner_slack FROM public.app_slack_people WHERE user_id = owner LIMIT 1;
  SELECT id INTO cid FROM public.app_conversations WHERE slack_channel_id = sid;
  IF grp THEN
    SELECT left(string_agg(coalesce(sp.name, 'Member'), ', ' ORDER BY sp.name), 120) INTO ttl
      FROM jsonb_array_elements_text(p->'members') m
      LEFT JOIN public.app_slack_people sp ON sp.slack_user_id = m
     WHERE m IS DISTINCT FROM owner_slack;
    IF cid IS NULL THEN
      INSERT INTO public.app_conversations (kind, created_by, slack_channel_id, is_private, title)
      VALUES ('direct', owner, sid, true, ttl) RETURNING id INTO cid;
    ELSE
      UPDATE public.app_conversations SET title = coalesce(ttl, title) WHERE id = cid;
    END IF;
    INSERT INTO public.app_slack_channel_members (slack_channel_id, slack_user_id)
    SELECT sid, m FROM jsonb_array_elements_text(p->'members') m ON CONFLICT DO NOTHING;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
    SELECT DISTINCT cid, sp.user_id, CASE WHEN public.is_staff(sp.user_id) THEN 'moderator' ELSE 'member' END, now()
      FROM public.app_slack_people sp
     WHERE sp.user_id IS NOT NULL AND sp.slack_user_id IN (SELECT jsonb_array_elements_text(p->'members'))
    ON CONFLICT DO NOTHING;
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
    VALUES (cid, owner, 'moderator', now()) ON CONFLICT DO NOTHING;
    RETURN cid;
  END IF;

  SELECT user_id INTO other_uid FROM public.app_slack_people WHERE slack_user_id = other;
  IF cid IS NULL AND other_uid IS NOT NULL THEN
    SELECT c.id INTO cid FROM public.app_conversations c
     WHERE c.kind = 'direct' AND c.slack_channel_id IS NULL
       AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = owner)
       AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = other_uid)
       AND (SELECT count(*) FROM public.app_conversation_members x WHERE x.conversation_id = c.id) = 2
     LIMIT 1;
    IF cid IS NOT NULL THEN UPDATE public.app_conversations SET slack_channel_id = sid WHERE id = cid; END IF;
  END IF;
  IF cid IS NULL THEN
    INSERT INTO public.app_conversations (kind, created_by, slack_channel_id, is_private)
    VALUES ('direct', owner, sid, true) RETURNING id INTO cid;
  END IF;
  INSERT INTO public.app_slack_channel_members (slack_channel_id, slack_user_id)
  VALUES (sid, other) ON CONFLICT DO NOTHING;
  IF owner_slack IS NOT NULL THEN
    INSERT INTO public.app_slack_channel_members (slack_channel_id, slack_user_id)
    VALUES (sid, owner_slack) ON CONFLICT DO NOTHING;
  END IF;
  INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
  VALUES (cid, owner, 'moderator', now()) ON CONFLICT DO NOTHING;
  IF other_uid IS NOT NULL AND other_uid <> owner THEN
    INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
    VALUES (cid, other_uid, CASE WHEN public.is_staff(other_uid) THEN 'moderator' ELSE 'member' END, now())
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN cid;
END $$;
REVOKE ALL ON FUNCTION public.app_slack_import_dm(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_slack_import_dm(jsonb) TO service_role;
