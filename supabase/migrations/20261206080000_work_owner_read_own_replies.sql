-- TF Work: desks and the website post as the Tech Faculty account, but posting did not move that account's
-- read marker, so answered chats showed as unread DMs (Bill 6 Dec). The API now moves it on every post;
-- this one-off catches up chats already answered: read up to our latest own top-level message.
UPDATE public.app_conversation_members cm
   SET last_read_at = x.last_own
  FROM (
    SELECT m.conversation_id, m.sender_id, max(m.created_at) AS last_own
      FROM public.app_messages m
     WHERE m.sender_id = public.app_work_owner_id() AND m.thread_root IS NULL
     GROUP BY m.conversation_id, m.sender_id
  ) x
 WHERE cm.conversation_id = x.conversation_id
   AND cm.user_id = x.sender_id
   AND (cm.last_read_at IS NULL OR cm.last_read_at < x.last_own);
