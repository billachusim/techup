-- TF Work (5 Dec 2026 audit): Slack pins are copied (the Talents and Students FAQs were pinned in Slack but TF Work
-- showed "Nothing is pinned yet"), and text already copied from Slack is cleaned up:
--  * "&amp;amp;" and other escaped characters in channel topics, descriptions and messages
--  * bare Slack channel links like "<#C0CK6Q2HUCC>" now read "#channel-name"
ALTER TABLE public.app_slack_mirror ADD COLUMN IF NOT EXISTS pins_checked_at timestamptz;

CREATE OR REPLACE FUNCTION public.app_slack_decode(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT replace(replace(replace(replace(replace(p, '&amp;amp;', '&'), '&amp;', '&'), '&lt;', '<'), '&gt;', '>'), '&amp;', '&')
$$;

UPDATE public.app_conversations
   SET topic = public.app_slack_decode(topic)
 WHERE topic ~ '&(amp|lt|gt);';
UPDATE public.app_conversations
   SET description = public.app_slack_decode(description)
 WHERE description ~ '&(amp|lt|gt);';
UPDATE public.app_messages
   SET body = public.app_slack_decode(body)
 WHERE source = 'slack' AND body ~ '&(amp|lt|gt);';

-- <#C...> (written "<#C...>" after decoding) -> #channel-name, using the copied channels.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT DISTINCT (regexp_matches(m.body, '<#([CG][A-Z0-9]+)>', 'g'))[1] AS cid
             FROM public.app_messages m WHERE m.source = 'slack' AND m.body ~ '<#[CG][A-Z0-9]+>'
  LOOP
    UPDATE public.app_messages m
       SET body = replace(m.body, '<#' || r.cid || '>',
                          '#' || coalesce((SELECT coalesce(c.slug, c.title) FROM public.app_conversations c WHERE c.slack_channel_id = r.cid), 'channel'))
     WHERE m.source = 'slack' AND strpos(m.body, '<#' || r.cid || '>') > 0;
  END LOOP;
END $$;

-- Pins are read on the next copy runs (every 6 hours per channel after that).
UPDATE public.app_slack_mirror SET pins_checked_at = NULL WHERE kind = 'channel';
