-- Bill, 22 Nov 2026: every side hustle role starts with a short FREE entry task
-- (1 piece of work in 1 week). Paid tasks (N5,000; N10,000 only for genuinely big
-- tasks) start only after the entry task is confirmed. Leaves roles that already
-- have a trial alone.
UPDATE public.talent_roles AS r
SET work_trial_works = 1,
    work_trial_days = 7,
    trial_brief = v.brief,
    updated_at = now()
FROM (VALUES
  ('side-hustles-marketing-social-media', 'Free entry task: pick one Tech Faculty product (Tech Faculty, Dear Claire, Eavesdrop or Ai Clopedia). Write one ready-to-post caption plus 5 hashtags for Instagram, and 3 genuine comments you would leave on a Tech Faculty post. Submit them in one note.'),
  ('side-hustles-admin-support', 'Free entry task: open https://techfaculty.ng/services, list 10 services with their category and starting price in a clean Google Sheet, and share the link (anyone with the link can view).'),
  ('side-hustles-field-sales', 'Free entry task: list 5 real businesses near you that could use a Tech Faculty service (website, AI WhatsApp assistant, training or staff). For each: name, what they need, who to speak to. Then write the short WhatsApp message you would send the best one.'),
  ('side-hustles-ai-automation', 'Free entry task: describe one small business task you would automate with AI (for example answering WhatsApp FAQs), the tools you would use and the steps, in under 200 words. Add a screenshot if you built a quick demo.'),
  ('side-hustles-content-creative', 'Free entry task: create one short post or 15-30 second video about the free Tech Faculty bootcamp (techfaculty.ng). Submit the file or a link.'),
  ('side-hustles-cybersecurity', 'Free entry task: run a basic, non-intrusive public check of https://techfaculty.ng (headers, SSL, visible info only; no scanning or attacks) and write a short report of 3 findings with a fix for each.'),
  ('side-hustles-testing-qa', 'Free entry task: install Dear Claire or Eavesdrop, use it for 3 days like a normal user, then send screenshots and a short report of anything broken or confusing.'),
  ('side-hustles-web-development', 'Free entry task: review https://techfaculty.ng on your phone and send 3 specific bugs or layout problems with screenshots, plus how you would fix one of them.')
) AS v(slug, brief)
WHERE r.slug = v.slug
  AND COALESCE(r.work_trial_works, 0) = 0;
