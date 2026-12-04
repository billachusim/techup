-- Tests for 20261205010000_work_home.sql. Runs in a transaction and rolls back.
BEGIN;
ALTER TABLE public.talent_profiles ADD COLUMN IF NOT EXISTS slack_user_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS slack_user_id text;
DO $$
DECLARE u1 uuid := gen_random_uuid(); cid uuid; j jsonb; n int; mid uuid;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (u1, 'ada2@example.com');
  PERFORM public.app_slack_import_people('[{"id":"UADA2","name":"Ada","email":"ada2@example.com","avatar":"https://a/ada.png"},{"id":"UBOB2","name":"Bob","avatar":"https://a/bob.png"}]');
  cid := public.app_slack_import_channel('{"id":"CHOME","name":"tf-lead-callers","topic":"Calls","is_private":true,"members":["UADA2","UBOB2"]}');
  PERFORM public.app_slack_link_people();
  PERFORM set_config('request.jwt.claim.sub', u1::text, true);
  -- Ada joined with last_read now; a new Slack message after that is unread.
  UPDATE app_conversation_members SET last_read_at = to_timestamp(1700000000) WHERE conversation_id = cid AND user_id = u1;
  PERFORM public.app_slack_import_messages(cid, '[{"ts":"1700000100.000001","user":"UBOB2","body":"call list ready"},
     {"ts":"1700000200.000001","user":"UBOB2","body":"reply","thread_ts":"1700000100.000001"}]');
  SELECT unread INTO n FROM public.app_work_sidebar() WHERE id = cid;
  ASSERT n = 1, 'one unread root message, got ' || n;
  ASSERT (SELECT name FROM public.app_work_sidebar() WHERE id = cid) = 'tf-lead-callers', 'channel named by slug';
  j := public.app_work_home_counts();
  ASSERT (j->>'catch_up')::int >= 1, 'catch up counted: ' || j;
  ASSERT (SELECT messages->0->'author'->>'name' FROM public.app_work_catch_up() WHERE conversation_id = cid) = 'Bob', 'catch up author';
  ASSERT (SELECT messages->0->'author'->>'avatar' FROM public.app_work_catch_up() WHERE conversation_id = cid) = 'https://a/bob.png', 'avatar';
  SELECT id INTO mid FROM public.app_work_messages(cid) WHERE thread_root IS NULL LIMIT 1;
  ASSERT (SELECT reply_count FROM public.app_work_messages(cid) WHERE id = mid) = 1, 'reply count';
  ASSERT (SELECT reply_people->0->>'name' FROM public.app_work_messages(cid) WHERE id = mid) = 'Bob', 'reply people';
  ASSERT (SELECT count(*) FROM public.app_work_messages(cid, mid)) = 2, 'thread view has root and reply';
  -- members: Ada (account) + Bob (Slack only)
  ASSERT (SELECT count(*) FROM public.app_work_channel_members(cid)) = 2, 'two members';
  ASSERT (public.app_work_channel(cid)->>'member_count')::int = 2, 'member count';
  -- mark read, then unread from the message
  PERFORM public.app_work_set_read(cid, true);
  ASSERT (SELECT unread FROM public.app_work_sidebar() WHERE id = cid) = 0, 'read';
  PERFORM public.app_work_set_read(cid, false, mid);
  ASSERT (SELECT unread FROM public.app_work_sidebar() WHERE id = cid) = 1, 'unread again';
  ASSERT (SELECT count(*) FROM public.app_work_search('call list')) = 1, 'search';
  RAISE NOTICE 'work_home_test: all passed';
END $$;
ROLLBACK;
