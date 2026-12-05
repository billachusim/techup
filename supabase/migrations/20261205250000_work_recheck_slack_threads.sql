-- TF Work (5 Dec 2026 audit): new replies in older Slack threads were not copied (e.g. Godfrey Williams' 4 Dec reply
-- under a 22 Sep #general post). The copier only re-read threads under messages from the last week. From now on the
-- Slack events endpoint queues any thread that gets a reply. This queues, once, every Slack channel thread that
-- already has replies in TF Work, so replies missed so far are copied (already-copied replies are skipped).
UPDATE public.app_slack_mirror m
   SET threads_pending = (
         SELECT array(SELECT DISTINCT x FROM unnest(coalesce(m.threads_pending, '{}') || coalesce(t.ts, '{}')) x)
       ),
       checked_at = NULL
  FROM (
    SELECT split_part(p.source_ref, ':', 1) AS ch, array_agg(DISTINCT split_part(p.source_ref, ':', 2)) AS ts
      FROM public.app_messages p
     WHERE p.source = 'slack' AND p.thread_root IS NULL AND p.source_ref LIKE '%:%'
       AND EXISTS (SELECT 1 FROM public.app_messages r WHERE r.thread_root = p.id)
     GROUP BY 1
  ) t
 WHERE m.kind = 'channel' AND m.channel_id = t.ch;
