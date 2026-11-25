-- Side-hustle recruiting (Bill, 25 Nov 2026): new talent can name who invited
-- them; staff tally real signups per inviter (₦1,000 per 10) in Admin > Talent.
ALTER TABLE public.talent_profiles
  ADD COLUMN IF NOT EXISTS invited_by text
  CHECK (invited_by IS NULL OR char_length(invited_by) <= 80);
