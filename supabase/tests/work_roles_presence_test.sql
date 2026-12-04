-- Tests for 20261205020000_work_roles_presence.sql. Runs in a transaction and rolls back.
BEGIN;
DO $$
DECLARE u1 uuid := gen_random_uuid(); u2 uuid := gen_random_uuid(); gen uuid; tal uuid; j jsonb; mid uuid;
BEGIN
  INSERT INTO auth.users (id, email) VALUES (u1, 'r1@example.com'), (u2, 'r2@example.com');
  gen := public.app_slack_import_channel('{"id":"C05DJTURDM4","name":"general","members":[]}');
  tal := public.app_slack_import_channel('{"id":"C0CNHHA546L","name":"talents-general","members":[]}');
  PERFORM set_config('request.jwt.claim.sub', u1::text, true);
  j := public.app_work_set_roles(ARRAY['talent','business','bogus'], 'founder');
  ASSERT (SELECT roles @> ARRAY['talent','business'] AND NOT ('bogus' = ANY (roles)) AND business_role = 'founder' FROM app_work_roles WHERE user_id = u1), 'roles saved';
  ASSERT EXISTS (SELECT 1 FROM app_conversation_members WHERE conversation_id = gen AND user_id = u1), 'joined general';
  ASSERT EXISTS (SELECT 1 FROM app_conversation_members WHERE conversation_id = tal AND user_id = u1), 'joined talents-general';
  ASSERT 'talents' = ANY (public.app_user_audiences(u1)), 'talent audience';
  ASSERT (public.app_work_my_roles()->>'onboarded')::boolean, 'onboarded';
  PERFORM public.app_work_set_presence(true, now() + interval '1 hour');
  ASSERT NOT public.app_push_allowed(u1, 'message'), 'paused';
  PERFORM public.app_work_set_presence(NULL, NULL, true);
  ASSERT public.app_push_allowed(u1, 'message'), 'unpaused';
  ASSERT (SELECT away FROM app_user_status WHERE user_id = u1), 'away kept';
  INSERT INTO app_messages (conversation_id, sender_id, body) VALUES (gen, u1, 'hello team') RETURNING id INTO mid;
  INSERT INTO app_message_reactions (message_id, user_id, emoji) VALUES (mid, u2, '👍'), (mid, u2, '🎉');
  ASSERT (SELECT count(*) FROM app_notifications WHERE user_id = u1 AND kind = 'reaction') = 1, 'one reaction alert';
  ASSERT public.app_notify_category('reaction') = 'mentions', 'reaction category';
  RAISE NOTICE 'work_roles_presence_test: all passed';
END $$;
ROLLBACK;
