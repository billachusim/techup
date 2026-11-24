-- Bill, 24 Nov 2026: the centre lead role is called "Lead Tutor" everywhere,
-- replacing "location manager" and "head tutor". Text only: slugs, ids and
-- links stay the same. No other wording changes.
UPDATE public.talent_roles SET
  title = regexp_replace(regexp_replace(title, 'location manager', 'Lead Tutor', 'gi'), 'head tutor', 'Lead Tutor', 'gi'),
  summary = regexp_replace(regexp_replace(summary, 'location manager', 'Lead Tutor', 'gi'), 'head tutor', 'Lead Tutor', 'gi'),
  description = regexp_replace(regexp_replace(description, 'location manager', 'Lead Tutor', 'gi'), 'head tutor', 'Lead Tutor', 'gi'),
  pay_text = regexp_replace(regexp_replace(pay_text, 'location manager', 'Lead Tutor', 'gi'), 'head tutor', 'Lead Tutor', 'gi'),
  trial_brief = regexp_replace(regexp_replace(trial_brief, 'location manager', 'Lead Tutor', 'gi'), 'head tutor', 'Lead Tutor', 'gi'),
  updated_at = now()
WHERE concat_ws(' ', title, summary, description, pay_text, trial_brief) ~* '(location manager|head tutor)';
