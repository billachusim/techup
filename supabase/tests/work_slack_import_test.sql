-- Tests for 20261205000000_work_slack_import.sql. Runs in a transaction and rolls back.
BEGIN;
-- Local stubs may lack these real columns.
ALTER TABLE public.talent_profiles ADD COLUMN IF NOT EXISTS slack_user_id text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS slack_user_id text;
DO $$
DECLARE u1 uuid := gen_random_uuid(); cid uuid; lounge uuid; res jsonb; root uuid; n int;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (u1, 'ada@example.com');
  -- people
  PERFORM public.app_slack_import_people('[{"id":"UADA","name":"Ada","email":"ADA@example.com"},{"id":"UBOB","name":"Bob"}]');
  ASSERT (SELECT count(*) FROM app_slack_people WHERE slack_user_id IN ('UADA','UBOB')) = 2, 'people imported';
  -- channel before link: Bob has no account
  cid := public.app_slack_import_channel('{"id":"CTEST1","name":"tf-deal-finders","topic":"Deals","is_private":true,"members":["UADA","UBOB"]}');
  ASSERT (SELECT is_private AND title = 'tf-deal-finders' AND slug = 'tf-deal-finders' FROM app_conversations WHERE id = cid), 'channel created';
  -- messages: root, reply, reply before root is skipped
  res := public.app_slack_import_messages(cid, '[{"ts":"1700000000.000100","user":"UBOB","body":"hello all","reactions":[{"name":"tada","count":2}]},
     {"ts":"1700000001.000200","user":"UADA","body":"hi Bob","thread_ts":"1700000000.000100"},
     {"ts":"1700000002.000300","user":"UADA","body":"orphan","thread_ts":"1699999999.000000"}]');
  ASSERT (res->>'added')::int = 2 AND (res->>'skipped')::int = 1, 'added 2 skipped 1: ' || res;
  SELECT id INTO root FROM app_messages WHERE conversation_id = cid AND thread_root IS NULL;
  ASSERT (SELECT reply_count FROM app_messages WHERE id = root) = 1, 'reply counted';
  ASSERT (SELECT author_label FROM app_messages WHERE id = root) = 'Bob', 'Bob label';
  ASSERT (SELECT created_at FROM app_messages WHERE id = root) = to_timestamp(1700000000.0001), 'slack time kept';
  -- re-import updates, no duplicate, reply count unchanged
  res := public.app_slack_import_messages(cid, '[{"ts":"1700000000.000100","user":"UBOB","body":"hello all","reactions":[{"name":"tada","count":3}]}]');
  ASSERT (res->>'updated')::int = 1, 'updated on re-import';
  ASSERT (SELECT reply_count FROM app_messages WHERE id = root) = 1, 'reply count unchanged';
  ASSERT (SELECT slack_reactions->0->>'count' FROM app_messages WHERE id = root) = '3', 'reactions updated';
  -- no notifications from imported replies
  ASSERT NOT EXISTS (SELECT 1 FROM app_notifications WHERE link LIKE '/chat/' || cid || '%'), 'imports never notify';
  -- linking by email: Ada owns her reply and joins the channel
  n := public.app_slack_link_people();
  ASSERT n >= 1, 'linked';
  ASSERT (SELECT sender_id FROM app_messages WHERE conversation_id = cid AND body = 'hi Bob') = u1, 'Ada owns her message';
  ASSERT EXISTS (SELECT 1 FROM app_conversation_members WHERE conversation_id = cid AND user_id = u1), 'Ada joined';
  -- lounge reuse
  SELECT id INTO lounge FROM app_conversations WHERE kind = 'channel' AND title = 'Talents lounge' AND slack_channel_id IS NULL LIMIT 1;
  IF lounge IS NOT NULL THEN
    ASSERT public.app_slack_import_channel('{"id":"C0CNHHA546L","name":"talents-general","members":[]}') = lounge, 'lounge reused';
  END IF;
  -- membership sync removes people who left
  PERFORM public.app_slack_import_channel('{"id":"CTEST1","name":"tf-deal-finders","members":["UADA"]}');
  ASSERT NOT EXISTS (SELECT 1 FROM app_slack_channel_members WHERE slack_channel_id = 'CTEST1' AND slack_user_id = 'UBOB'), 'Bob removed';
  RAISE NOTICE 'work_slack_import_test: all passed';
END $$;
ROLLBACK;
