-- Tech Faculty Work search, like Slack's (5 Dec 2026 audit, Bill):
--  * every word must appear, in any order ("submit flyer" finds "submit my flyer"); "quoted words" stay a phrase
--  * from:name finds messages by that person (display name, partial is fine): "from:kaylee screenshots"
--  * in:channel limits it to one channel or chat: "in:talents-general pay"
-- Before, the whole query had to appear as typed, and there was no way to search by person.
CREATE OR REPLACE FUNCTION public.app_work_search(p_query text, p_limit integer DEFAULT 50)
RETURNS TABLE (message_id uuid, conversation_id uuid, chat_name text, thread_root uuid, author jsonb, body text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  tok text; words text[] := '{}'; who text[] := '{}'; place text[] := '{}';
  pats text[]; uids uuid[]; sids text[];
BEGIN
  FOR tok IN SELECT (regexp_matches(coalesce(p_query, ''), '"[^"]+"|\S+', 'g'))[1] LOOP
    IF tok ~* '^from:.+' THEN who := who || ltrim(substr(tok, 6), '@');
    ELSIF tok ~* '^in:.+' THEN place := place || ltrim(substr(tok, 4), '#');
    ELSE
      tok := trim(both '"' FROM tok);
      IF char_length(tok) >= 1 THEN words := words || tok; END IF;
    END IF;
  END LOOP;
  -- Something to search for: a word of 2+ letters, a phrase, or a person/channel filter.
  IF NOT (EXISTS (SELECT 1 FROM unnest(words) w WHERE char_length(w) >= 2) OR cardinality(who) > 0 OR cardinality(place) > 0) THEN
    RETURN;
  END IF;
  -- from:name -> the people whose TF Work name (or Slack name) matches, worked out once.
  IF cardinality(who) > 0 THEN
    pats := ARRAY(SELECT '%' || w || '%' FROM unnest(who) w);
    uids := ARRAY(SELECT p.id FROM public.profiles p WHERE public.app_work_name(p.id) ILIKE ALL (pats));
    sids := ARRAY(SELECT sp.slack_user_id FROM public.app_slack_people sp
                   WHERE coalesce(sp.name, '') ILIKE ALL (pats) OR coalesce(sp.real_name, '') ILIKE ALL (pats));
  END IF;
  RETURN QUERY
  SELECT x.id, x.conversation_id, x.name, x.thread_root, x.author, left(x.body, 400), x.created_at
    FROM (
      SELECT m.id, m.conversation_id, s.name, m.thread_root, m.body, m.created_at,
             public.app_work_author(m.sender_id, m.slack_user_id, m.author_label, s.desk) AS author
        FROM public.app_work_sidebar() s
        JOIN public.app_messages m ON m.conversation_id = s.id
       WHERE m.deleted_at IS NULL AND m.hidden_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM unnest(words) w WHERE m.body NOT ILIKE '%' || w || '%')
         AND NOT EXISTS (SELECT 1 FROM unnest(place) p WHERE s.name NOT ILIKE '%' || p || '%')
         AND (pats IS NULL
              OR m.sender_id = ANY (uids)
              OR (m.sender_id IS NULL AND (m.slack_user_id = ANY (sids) OR coalesce(m.author_label, '') ILIKE ALL (pats))))
    ) x
   ORDER BY x.created_at DESC
   LIMIT least(greatest(coalesce(p_limit, 50), 1), 200);
END $$;
REVOKE ALL ON FUNCTION public.app_work_search(text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_work_search(text, integer) TO authenticated;
