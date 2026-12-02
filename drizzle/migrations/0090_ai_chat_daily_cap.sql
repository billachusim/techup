-- Faculty AI chat: daily question cap for signed-in people (Bill, 2 Dec 2026),
-- to save AI credits. The edge function claims one question per message; staff
-- are not capped. Days follow Lagos time.
CREATE TABLE IF NOT EXISTS public.ai_chat_daily_usage (
  user_id uuid NOT NULL,
  day date NOT NULL,
  questions integer NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);

ALTER TABLE public.ai_chat_daily_usage ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ai_chat_daily_usage FROM anon, authenticated;
GRANT ALL ON public.ai_chat_daily_usage TO service_role;

CREATE OR REPLACE FUNCTION public.claim_user_ai_chat(_user_id uuid, _daily integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  today date := (now() AT TIME ZONE 'Africa/Lagos')::date;
  used integer;
BEGIN
  INSERT INTO public.ai_chat_daily_usage (user_id, day, questions)
  VALUES (_user_id, today, 1)
  ON CONFLICT (user_id, day) DO UPDATE
    SET questions = public.ai_chat_daily_usage.questions + 1
    WHERE public.ai_chat_daily_usage.questions < _daily
  RETURNING questions INTO used;
  RETURN used IS NOT NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_user_ai_chat(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_user_ai_chat(uuid, integer) TO service_role;