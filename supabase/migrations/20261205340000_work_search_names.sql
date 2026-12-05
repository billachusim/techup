-- Tech Faculty Work search finds people's messages by their name (5 Dec 2026, Bill):
-- Bill searched "Somi" (sommy) and got 0 messages: a word only matched message text, so a person's own
-- messages never came up unless they typed their own name. Now each word matches the message text OR
-- the sender's name, with the same close-match People search uses ("Somi" = "sommy", "Kayle" = "kaylee").
-- The Tech Faculty accounts are left out of name matching, so "tech" or "faculty" still only finds those words.
-- Everything else stays as in 20261205300000 (every word must match; "quoted phrases"; from:; in:).
CREATE OR REPLACE FUNCTION public.app_work_search(p_query text, p_limit integer DEFAULT 50)
RETURNS TABLE (message_id uuid, conversation_id uuid, chat_name text, thread_root uuid, author jsonb, body text, created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  tok text; words text[] := '{}'; who text[] := '{}'; place text[] := '{}';
  pats text[]; uids uuid[]; sids text[];
  keys text[]; named text[] := '{}';
BEGIN
  FOR tok IN SELECT (regexp_matches(coalesce(p_query, ''), '"[^"]+"|\S+', 'g'))[1] LOOP
    IF tok ~* '^from:.+' THEN who := who || ltrim(substr(tok, 6), '@');
    ELSIF tok ~* '^in:.+' THEN place := place || ltrim(substr(tok, 4), '#');
    ELSE
      tok := trim(both '"' FROM tok);
      IF char_length(tok) >= 1 THEN words := words || tok; END IF;
    END IF;
  END LOOP;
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
  -- Plain words that look like a name (3+ letters after the close-match key): which people they name,
  -- worked out once as "word number|person id" so each word is checked on its own.
  keys := ARRAY(SELECT public.app_work_name_key(w) FROM unnest(words) w);
  IF EXISTS (SELECT 1 FROM unnest(keys) k WHERE char_length(k) >= 3) THEN
    named := ARRAY(
      SELECT k.i || '|' || p.id::text
        FROM unnest(keys) WITH ORDINALITY k(key, i)
        JOIN public.profiles p ON strpos(public.app_work_name_key(public.app_work_name(p.id)), k.key) > 0
       WHERE char_length(k.key) >= 3 AND public.app_work_name(p.id) NOT ILIKE '%tech faculty%'
      UNION
      SELECT k.i || '|' || sp.slack_user_id
        FROM unnest(keys) WITH ORDINALITY k(key, i)
        JOIN public.app_slack_people sp
          ON strpos(public.app_work_name_key(sp.name), k.key) > 0
          OR strpos(public.app_work_name_key(sp.real_name), k.key) > 0
       WHERE char_length(k.key) >= 3
         AND coalesce(sp.name, '') NOT ILIKE '%tech faculty%' AND coalesce(sp.real_name, '') NOT ILIKE '%tech faculty%');
  END IF;
  RETURN QUERY
  SELECT x.id, x.conversation_id, x.name, x.thread_root, x.author, left(x.body, 400), x.created_at
    FROM (
      SELECT m.id, m.conversation_id, s.name, m.thread_root, m.body, m.created_at,
             public.app_work_author(m.sender_id, m.slack_user_id, m.author_label, s.desk) AS author
        FROM public.app_work_sidebar() s
        JOIN public.app_messages m ON m.conversation_id = s.id
       WHERE m.deleted_at IS NULL AND m.hidden_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM unnest(words, keys) WITH ORDINALITY w(word, key, i)
            WHERE m.body NOT ILIKE '%' || w.word || '%'
              AND NOT (char_length(w.key) >= 3 AND (
                    (m.sender_id IS NOT NULL AND (w.i || '|' || m.sender_id::text) = ANY (named))
                 OR (m.sender_id IS NULL AND m.slack_user_id IS NOT NULL AND (w.i || '|' || m.slack_user_id) = ANY (named))
                 OR (m.sender_id IS NULL AND coalesce(m.author_label, '') NOT ILIKE '%tech faculty%'
                     AND strpos(public.app_work_name_key(m.author_label), w.key) > 0))))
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
