-- lovable-cron-fallback-reviewed: Slack history backfill requires checks every 3 minutes (480 runs/day) during initial import; recurring database cost accepted.
-- Tech Faculty Work: every Slack DM of the Tech Faculty NG account becomes a real Work DM with its whole
-- history (both sides, threads, reactions), like channels. People without an account yet show by their
-- Slack name; when they sign in, app_slack_link_people gives them the chat and their messages.

-- One Slack DM: {id: 'D...', user: 'U...' (the other person)}. Returns the Work chat id.
CREATE OR REPLACE FUNCTION public.app_slack_import_dm(p jsonb)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cid uuid; sid text := p->>'id'; other text := p->>'user'; owner uuid := public.app_work_owner_id();
        other_uid uuid; owner_slack text;
BEGIN
  IF coalesce(sid, '') = '' OR coalesce(other, '') = '' THEN RAISE EXCEPTION 'DM id or person missing'; END IF;
  IF owner IS NULL THEN RAISE EXCEPTION 'Workspace owner account not found'; END IF;
  SELECT slack_user_id INTO owner_slack FROM public.app_slack_people WHERE user_id = owner LIMIT 1;
  SELECT user_id INTO other_uid FROM public.app_slack_people WHERE slack_user_id = other;
  SELECT id INTO cid FROM public.app_conversations WHERE slack_channel_id = sid;
  -- Adopt a DM already started in Work between the owner and this person.
  IF cid IS NULL AND other_uid IS NOT NULL THEN
    SELECT c.id INTO cid FROM public.app_conversations c
     WHERE c.kind = 'direct' AND c.slack_channel_id IS NULL
       AND EXISTS (SELECT 1 FROM public.app_conversation_members a WHERE a.conversation_id = c.id AND a.user_id = owner)
       AND EXISTS (SELECT 1 FROM public.app_conversation_members b WHERE b.conversation_id = c.id AND b.user_id = other_uid)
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

-- Copy every Slack DM again from the start, now into real DMs (the old copy only went to desk chats).
UPDATE public.app_slack_mirror SET backfill_done = false, backfill_cursor = NULL, threads_pending = '{}'::text[],
       last_ts = NULL, seeded = false, checked_at = NULL, note = NULL
 WHERE kind = 'im';

-- Sidebar: a DM with someone who hasn't joined yet is named by their Slack name.
CREATE OR REPLACE FUNCTION public.app_work_sidebar()
RETURNS TABLE (id uuid, kind text, name text, is_private boolean, topic text, unread integer, mentions integer,
               last_message_at timestamptz, last_message_preview text, muted boolean, can_post boolean, desk text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT c.id, c.kind,
    CASE WHEN c.kind = 'channel' THEN coalesce(c.slug, c.title)
         WHEN c.kind = 'support' AND c.owner_user_id = auth.uid() THEN coalesce(public.app_desk_label(c.desk), 'Tech Faculty support')
         WHEN c.kind = 'support' THEN coalesce(nullif((SELECT p.name FROM public.profiles p WHERE p.id = c.owner_user_id), ''), 'Member')
         WHEN c.kind = 'direct' THEN coalesce(c.title,
           (SELECT nullif(p.name, '') FROM public.app_conversation_members o
              LEFT JOIN public.profiles p ON p.id = o.user_id
             WHERE o.conversation_id = c.id AND o.user_id <> auth.uid() LIMIT 1),
           (SELECT sp.name FROM public.app_slack_channel_members scm
              JOIN public.app_slack_people sp ON sp.slack_user_id = scm.slack_user_id
             WHERE c.slack_channel_id IS NOT NULL AND scm.slack_channel_id = c.slack_channel_id
               AND sp.user_id IS DISTINCT FROM auth.uid() AND sp.user_id IS DISTINCT FROM c.created_by LIMIT 1),
           'Member')
         ELSE c.title END,
    c.is_private, c.topic,
    (SELECT count(*)::int FROM public.app_messages m
      WHERE m.conversation_id = c.id AND m.deleted_at IS NULL AND m.hidden_at IS NULL AND m.thread_root IS NULL
        AND m.sender_id IS DISTINCT FROM auth.uid() AND m.created_at > coalesce(me.last_read_at, '-infinity')),
    (SELECT count(*)::int FROM public.app_messages m
      WHERE m.conversation_id = c.id AND m.deleted_at IS NULL AND (auth.uid() = ANY (m.mentions) OR m.mention_all)
        AND m.sender_id IS DISTINCT FROM auth.uid() AND m.created_at > coalesce(me.last_read_at, '-infinity')),
    c.last_message_at, c.last_message_preview, coalesce(me.muted, false), public.app_can_post(c.id), c.desk
  FROM public.app_conversations c
  LEFT JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
  WHERE c.archived_at IS NULL
    AND (me.user_id IS NOT NULL OR (public.is_staff(auth.uid()) AND c.kind = 'support'))
  ORDER BY c.kind = 'channel' DESC, lower(coalesce(c.slug, c.title, '')), c.last_message_at DESC NULLS LAST
$$;

-- Copy faster while the full history comes over (every 3 minutes; Slack's limit is ~50 history calls a minute).
DO $$ BEGIN
  PERFORM cron.unschedule('app-slack-mirror');
EXCEPTION WHEN others THEN NULL; END $$;
SELECT cron.schedule('app-slack-mirror', '*/3 * * * *', $cron$
  SELECT net.http_post(
    url := 'https://techfaculty.ng/api/public/jobs/slack-mirror',
    headers := jsonb_build_object('Content-Type', 'application/json',
                 'x-cron-secret', (SELECT secret FROM public.cron_secrets WHERE job = 'slack-mirror')),
    body := '{"trigger":"cron"}'::jsonb,
    timeout_milliseconds := 60000
  );
$cron$);