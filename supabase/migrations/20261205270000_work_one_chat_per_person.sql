-- TF Work: one chat per person, like Slack (Bill, 5 Dec 2026: "we'll do it as Slack since we are mirroring Slack").
-- On Slack every person had one DM with the Tech Faculty account, and HR, Accounts, Claire and GM all answered there,
-- signing their names. TF Work had a separate chat per desk (HR, Accounts, Claire, GM, Support), so active people
-- were split across up to five chats, and the desks' connector (which posts as the Tech Faculty account) could not
-- see them at all. This moves every desk chat into the person's DM with the Tech Faculty account:
--   * messages are moved, never deleted; each keeps where it came from in moved_from (so the move can be undone);
--   * Slack copies the old desk import already had in the DM stay behind in the archived desk chat (no doubles);
--   * the emptied desk chats are archived and point to the DM (merged_into), so anything still sent there lands in it;
--   * the person is read as far as they had read; the Tech Faculty account is read up to the desk's last reply,
--     so only the person's messages after that reply show as unread (what still needs an answer);
--   * from now on, opening a desk (HR, Accounts, ...) opens that same DM.
-- Task review chats (one per submission) are not touched.

ALTER TABLE public.app_messages ADD COLUMN IF NOT EXISTS moved_from uuid;

CREATE OR REPLACE FUNCTION public.app_work_merge_desk_chats()
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  owner uuid := public.app_work_owner_id();
  r record; dm uuid; existed boolean; replied timestamptz; person_read timestamptz;
  chats int := 0; moved int := 0; n int; doubles int := 0;
BEGIN
  IF owner IS NULL THEN RAISE EXCEPTION 'No Tech Faculty account found'; END IF;
  FOR r IN
    SELECT c.id, c.owner_user_id AS person FROM public.app_conversations c
     WHERE c.kind = 'support' AND c.archived_at IS NULL AND c.merged_into IS NULL
       AND c.owner_user_id IS NOT NULL AND c.owner_user_id <> owner
       AND EXISTS (SELECT 1 FROM auth.users u WHERE u.id = c.owner_user_id)
     ORDER BY c.owner_user_id, c.created_at
  LOOP
    SELECT c.id INTO dm FROM public.app_conversations c
     WHERE c.kind = 'direct' AND c.archived_at IS NULL
       AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = owner)
       AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = r.person)
       AND (SELECT count(*) FROM public.app_conversation_members x WHERE x.conversation_id = c.id) = 2
     ORDER BY c.last_message_at DESC NULLS LAST LIMIT 1;
    existed := dm IS NOT NULL;
    IF NOT existed THEN
      INSERT INTO public.app_conversations (kind, created_by, is_private) VALUES ('direct', owner, true) RETURNING id INTO dm;
      INSERT INTO public.app_conversation_members (conversation_id, user_id, role, last_read_at)
      VALUES (dm, owner, 'moderator', '-infinity'),
             (dm, r.person, CASE WHEN public.is_staff(r.person) THEN 'moderator' ELSE 'member' END, '-infinity');
    END IF;

    -- Slack copies the DM already holds stay behind.
    SELECT count(*) INTO n FROM public.app_messages s
     WHERE s.conversation_id = r.id AND s.source = 'slack' AND s.source_ref IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.app_messages d WHERE d.conversation_id = dm AND d.source = 'slack'
                    AND d.source_ref = regexp_replace(s.source_ref, '^slack:', ''));
    doubles := doubles + n;

    replied := (SELECT max(m.created_at) FROM public.app_messages m
                 WHERE m.conversation_id = r.id AND m.deleted_at IS NULL AND m.sender_id IS DISTINCT FROM r.person);
    person_read := (SELECT last_read_at FROM public.app_conversation_members WHERE conversation_id = r.id AND user_id = r.person);

    UPDATE public.app_messages s
       SET conversation_id = dm, moved_from = r.id,
           source_ref = CASE WHEN s.source = 'slack' THEN regexp_replace(s.source_ref, '^slack:', '') ELSE s.source_ref END
     WHERE s.conversation_id = r.id
       AND (s.source_ref IS NULL OR NOT EXISTS (
             SELECT 1 FROM public.app_messages d WHERE d.conversation_id = dm AND d.source = s.source
                AND d.source_ref = CASE WHEN s.source = 'slack' THEN regexp_replace(s.source_ref, '^slack:', '') ELSE s.source_ref END));
    GET DIAGNOSTICS n = ROW_COUNT;
    moved := moved + n;

    UPDATE public.app_conversation_members SET last_read_at = greatest(last_read_at, coalesce(person_read, '-infinity'))
     WHERE conversation_id = dm AND user_id = r.person;
    UPDATE public.app_conversation_members SET last_read_at = greatest(last_read_at, coalesce(replied, '-infinity'))
     WHERE conversation_id = dm AND user_id = owner;

    UPDATE public.app_conversations SET archived_at = now(), merged_into = dm WHERE id = r.id;
    chats := chats + 1;
  END LOOP;

  -- DMs show their real latest message.
  UPDATE public.app_conversations c
     SET last_message_at = x.at, last_message_preview = left(x.body, 140)
    FROM (SELECT DISTINCT ON (m.conversation_id) m.conversation_id, m.created_at AS at, m.body
            FROM public.app_messages m
           WHERE m.deleted_at IS NULL AND m.thread_root IS NULL AND m.moved_from IS NOT NULL
           ORDER BY m.conversation_id, m.created_at DESC) x
   WHERE c.id = x.conversation_id AND (c.last_message_at IS NULL OR c.last_message_at < x.at);

  RETURN jsonb_build_object('desk_chats_merged', chats, 'messages_moved', moved, 'slack_doubles_left', doubles);
END $$;
REVOKE ALL ON FUNCTION public.app_work_merge_desk_chats() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_work_merge_desk_chats() TO service_role;

-- Opening any desk now opens the person's one DM with the Tech Faculty account.
CREATE OR REPLACE FUNCTION public.app_ensure_desk(p_user uuid, p_desk text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; owner uuid := public.app_work_owner_id();
BEGIN
  IF p_desk NOT IN ('support','hr','accounts','gm','claire') THEN RAISE EXCEPTION 'Unknown desk'; END IF;
  IF owner IS NULL OR p_user IS NULL OR p_user = owner THEN
    SELECT id INTO cid FROM public.app_conversations
     WHERE kind = 'support' AND owner_user_id = p_user AND desk = p_desk;
    RETURN coalesce((SELECT merged_into FROM public.app_conversations WHERE id = cid), cid);
  END IF;
  RETURN public.app_work_api_direct(owner, p_user);
END $$;

-- Desk notices (welcomes and the like) in a DM come from the Tech Faculty account, as on Slack,
-- so they never count as unread for it.
CREATE OR REPLACE FUNCTION public.app_post_system(p_conv uuid, p_body text, p_ref text DEFAULT NULL,
  p_source text DEFAULT 'system', p_label text DEFAULT NULL, p_at timestamptz DEFAULT NULL, p_sender uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mid uuid; s uuid := p_sender;
BEGIN
  IF p_conv IS NULL OR coalesce(trim(p_body), '') = '' THEN RETURN NULL; END IF;
  IF s IS NULL AND p_source IN ('system','website')
     AND EXISTS (SELECT 1 FROM public.app_conversations c WHERE c.id = p_conv AND c.kind = 'direct')
     AND EXISTS (SELECT 1 FROM public.app_conversation_members m WHERE m.conversation_id = p_conv AND m.user_id = public.app_work_owner_id()) THEN
    s := public.app_work_owner_id();
  END IF;
  INSERT INTO public.app_messages (conversation_id, sender_id, body, source, source_ref, author_label, created_at)
  VALUES (p_conv, s, left(p_body, 4000), p_source, p_ref, left(p_label, 80), coalesce(p_at, now()))
  ON CONFLICT (conversation_id, source, source_ref) WHERE source_ref IS NOT NULL DO NOTHING
  RETURNING id INTO mid;
  RETURN mid;
END $$;

SELECT public.app_work_merge_desk_chats();
