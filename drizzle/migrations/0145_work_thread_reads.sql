-- TF Work: threads stop showing as new once you open them, like Slack (Bill, 5 Dec 2026 audit: "threads stay new").
-- Before, a thread counted as read only when its whole chat was read, so opening the thread itself changed nothing.
CREATE TABLE IF NOT EXISTS public.app_thread_reads (
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  root_id uuid NOT NULL REFERENCES public.app_messages(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, root_id)
);
ALTER TABLE public.app_thread_reads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "app thread reads own" ON public.app_thread_reads;
CREATE POLICY "app thread reads own" ON public.app_thread_reads FOR SELECT TO authenticated USING (user_id = auth.uid());
GRANT SELECT ON public.app_thread_reads TO authenticated;
GRANT ALL ON public.app_thread_reads TO service_role;

-- Mark one thread read up to now (called when the thread is opened or a reply arrives while it is open).
CREATE OR REPLACE FUNCTION public.app_mark_thread_read(p_root uuid)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  INSERT INTO public.app_thread_reads (user_id, root_id, read_at)
  SELECT auth.uid(), p_root, now()
   WHERE auth.uid() IS NOT NULL AND EXISTS (SELECT 1 FROM public.app_messages m WHERE m.id = p_root)
  ON CONFLICT (user_id, root_id) DO UPDATE SET read_at = EXCLUDED.read_at
$$;
REVOKE ALL ON FUNCTION public.app_mark_thread_read(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_mark_thread_read(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.app_my_threads()
RETURNS TABLE (root_id uuid, conversation_id uuid, chat_title text, root_body text, reply_count integer,
               last_reply_at timestamptz, unread boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT r.id, r.conversation_id, coalesce(c.title, public.app_desk_label(c.desk), 'Chat'), left(r.body, 200),
         r.reply_count, r.last_reply_at,
         r.last_reply_at > coalesce(tr.read_at, me.last_read_at, '-infinity')
    FROM public.app_messages r
    JOIN public.app_conversations c ON c.id = r.conversation_id
    JOIN public.app_conversation_members me ON me.conversation_id = c.id AND me.user_id = auth.uid()
    LEFT JOIN public.app_thread_reads tr ON tr.root_id = r.id AND tr.user_id = auth.uid()
   WHERE r.reply_count > 0 AND r.deleted_at IS NULL
     AND (r.sender_id = auth.uid() OR EXISTS (SELECT 1 FROM public.app_messages x WHERE x.thread_root = r.id AND x.sender_id = auth.uid())
          OR auth.uid() = ANY (r.mentions))
   ORDER BY r.last_reply_at DESC
   LIMIT 100
$$;
