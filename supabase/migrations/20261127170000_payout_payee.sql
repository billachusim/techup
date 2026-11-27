-- Bill, 27 Nov 2026: the admin Earnings tab shows every person we paid, even before their
-- website profile is linked. Store the payee name and category from the sheet.
ALTER TABLE public.talent_payouts ADD COLUMN IF NOT EXISTS payee text;
ALTER TABLE public.talent_payouts ADD COLUMN IF NOT EXISTS category text;
