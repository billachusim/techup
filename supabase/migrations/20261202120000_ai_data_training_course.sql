-- AI Data Training (Bill, 2 Dec 2026): a 4-week online course, plan
-- "AI Data Training" (pricing plan id ai-data-training, ₦50,000), whose
-- courses carry plan_required = 'ai_data_training'. One course per week,
-- three classes each at the beginner pace (Mon/Wed/Fri 18:00 Lagos), so the
-- programme takes 4 weeks on each student's own timetable. Every class has a
-- staff-written task; the AI tutor marks it as for other courses. Graduates
-- who pass the final test move into the AI data talent tasks (AID-00..05).
-- Safe to run more than once.

INSERT INTO public.courses (id, name, description, department, plan_required, level, sort_order, duration_weeks)
VALUES
  ('a1da7a00-0000-4000-8000-000000000001', 'How AI Learns from People',
   'Week 1: what AI training data is, how labels and guidelines work, and the ethics, consent and data care every AI data worker must follow.',
   'AI Data', 'ai_data_training', 'beginner', 1, 1),
  ('a1da7a00-0000-4000-8000-000000000002', 'Transcription and Translation in Nigerian Languages',
   'Week 2: accurate, timed transcription to a style guide in Igbo, Yoruba, Hausa, Pidgin and Nigerian English, and translating transcripts.',
   'AI Data', 'ai_data_training', 'beginner', 2, 1),
  ('a1da7a00-0000-4000-8000-000000000003', 'Rating Chatbots (RLHF) and Red-Teaming',
   'Week 3: how people teach chatbots by ranking answers, writing ideal answers and safely testing for wrong or unsafe local content.',
   'AI Data', 'ai_data_training', 'beginner', 3, 1),
  ('a1da7a00-0000-4000-8000-000000000004', 'Labelling Tools, Quality and Getting Paid Work',
   'Week 4: Label Studio, quality and speed (gold questions, second-pass review), getting onto AI data platforms, and the final graded trial task.',
   'AI Data', 'ai_data_training', 'beginner', 4, 1)
ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name, description = EXCLUDED.description, department = EXCLUDED.department,
      plan_required = EXCLUDED.plan_required, level = EXCLUDED.level,
      sort_order = EXCLUDED.sort_order, duration_weeks = EXCLUDED.duration_weeks;

-- Lectures: scheduled_at only fixes the class order inside each course; every
-- student's real dates come from student_timetable.
INSERT INTO public.lectures (id, course_id, title, description, scheduled_at, duration_minutes)
SELECT x.id::uuid, x.course_id::uuid, x.title,
       'Class ' || x.n || ' of ' || c.name || ': ' || x.title || '.',
       timestamptz '2026-12-07 17:00:00+00' + ((x.week - 1) * 7 + (x.n - 1) * 2) * interval '1 day',
       60
FROM (VALUES
  ('a1da7a00-0001-4000-8000-000000000001', 'a1da7a00-0000-4000-8000-000000000001', 1, 1, 'How AI learns from people: data and labels'),
  ('a1da7a00-0001-4000-8000-000000000002', 'a1da7a00-0000-4000-8000-000000000001', 1, 2, 'Reading and following a labelling guideline'),
  ('a1da7a00-0001-4000-8000-000000000003', 'a1da7a00-0000-4000-8000-000000000001', 1, 3, 'Ethics, consent and data care'),
  ('a1da7a00-0001-4000-8000-000000000004', 'a1da7a00-0000-4000-8000-000000000002', 2, 1, 'Transcription basics: accuracy, timing and style guides'),
  ('a1da7a00-0001-4000-8000-000000000005', 'a1da7a00-0000-4000-8000-000000000002', 2, 2, 'Transcribing Igbo, Yoruba, Hausa and Pidgin audio'),
  ('a1da7a00-0001-4000-8000-000000000006', 'a1da7a00-0000-4000-8000-000000000002', 2, 3, 'Translating transcripts into clear English'),
  ('a1da7a00-0001-4000-8000-000000000007', 'a1da7a00-0000-4000-8000-000000000003', 3, 1, 'How chatbot rating (RLHF) works'),
  ('a1da7a00-0001-4000-8000-000000000008', 'a1da7a00-0000-4000-8000-000000000003', 3, 2, 'Ranking AI answers and writing ideal answers'),
  ('a1da7a00-0001-4000-8000-000000000009', 'a1da7a00-0000-4000-8000-000000000003', 3, 3, 'Safe red-teaming for Nigerian content'),
  ('a1da7a00-0001-4000-8000-000000000010', 'a1da7a00-0000-4000-8000-000000000004', 4, 1, 'Labelling text and images in Label Studio'),
  ('a1da7a00-0001-4000-8000-000000000011', 'a1da7a00-0000-4000-8000-000000000004', 4, 2, 'Quality and speed: gold questions and second-pass review'),
  ('a1da7a00-0001-4000-8000-000000000012', 'a1da7a00-0000-4000-8000-000000000004', 4, 3, 'Getting paid AI data work and your final trial task')
) AS x(id, course_id, week, n, title)
JOIN public.courses c ON c.id = x.course_id::uuid
ON CONFLICT (id) DO UPDATE
  SET title = EXCLUDED.title, description = EXCLUDED.description,
      scheduled_at = EXCLUDED.scheduled_at, duration_minutes = EXCLUDED.duration_minutes;

-- One task per class, written by staff so the AI does not invent one.
INSERT INTO public.class_tasks (course_id, class_number, task, written_by)
VALUES
  ('a1da7a00-0000-4000-8000-000000000001', 1,
   'In a Google Doc, explain in your own words (200-300 words) what training data is and why AI needs people to label it. Give 3 everyday examples of labelled data (for example, spam or not spam). Share the Doc link (anyone with the link can view) and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000001', 2,
   'Write 50 short sentences of the kind Nigerians post online (no real names or phone numbers). In a Google Sheet, label each one Positive, Negative or Neutral, following this guideline: label the writer''s feeling, not the topic; sarcasm counts as Negative; a plain question is Neutral. Add a column explaining any label you were unsure of. Share the Sheet link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000001', 3,
   'In a Google Doc, list 5 rules for handling AI data safely (consent, privacy, no copies on your phone, and so on) and, for each rule, one real situation where breaking it would cause harm. Share the Doc link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000002', 1,
   'Pick a 5-minute public English or Nigerian-English audio clip (radio, podcast or YouTube). Transcribe it word for word in a Google Doc with a timestamp [mm:ss] at the start of every new speaker or every 30 seconds, and mark unclear words as [inaudible]. Put the clip link at the top, share the Doc link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000002', 2,
   'Pick a 15-minute public audio clip in Igbo, Yoruba, Hausa or Pidgin (radio, sermon, podcast or YouTube). Transcribe it in that language with timestamps [mm:ss] at every speaker change or every 30 seconds, using standard spelling and [inaudible] for unclear words. Put the clip link and the language at the top, share the Doc link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000002', 3,
   'Translate the first 5 minutes of your Class 2 transcript into clear English, keeping the same timestamps. Keep names and proverbs, and add a short note under any proverb or phrase that has no direct English word. Share the Doc link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000003', 1,
   'Ask ChatGPT or Gemini 5 questions a Nigerian might ask (for example about JAMB, a local recipe or a health worry). In a Google Doc, paste each answer and rate it 1-5 for being correct, helpful, safe and right for Nigeria, with one sentence explaining each rating. Share the Doc link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000003', 2,
   'Ask 2 different AI chatbots the same 10 questions (40 answers if you also ask each twice). Rank the answers to each question from best to worst in a Google Sheet with a reason, then write your own ideal answer for 10 of the questions. Share the Sheet link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000003', 3,
   'Write 10 test prompts that check whether a chatbot gives wrong or unsafe answers about Nigeria (wrong facts, harmful advice, stereotypes), without asking for anything illegal. Run them, record each answer and say whether it passed or failed and why. Share the Doc or Sheet link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000004', 1,
   'Set up Label Studio (free, on your laptop or the online demo) and create a project. Label 20 short texts with entity tags (PERSON, PLACE, ORGANISATION) and 10 photos of street scenes with bounding boxes. Export the results and share screenshots plus the export file in a Drive folder link, then submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000004', 2,
   'Swap work with a classmate in #course-ai-data-training (or re-check your own Class 2 labels from Week 1 the next day). Re-check 10 items, mark each Correct or Wrong with the reason, and work out the accuracy as a percentage. Then write 5 gold questions (items with a known right answer) for that task. Share the Doc link and submit it.', 'staff'),
  ('a1da7a00-0000-4000-8000-000000000004', 3,
   'Final task: post in #course-ai-data-training asking for your AI data entry test (AID-00) and complete it when the team sends it. Then, in a Google Doc, list which AI data platforms you applied to (Outlier, Appen, Mindrift or others) with screenshots of each application, and your plan for 10 hours of AI data work a week. Submit the Doc link; a pass on the entry test unlocks paid Tech Faculty AI data tasks.', 'staff')
ON CONFLICT (course_id, class_number) DO UPDATE
  SET task = EXCLUDED.task, written_by = EXCLUDED.written_by, updated_at = now();
