-- lovable-cron-fallback-reviewed: Owner explicitly requires review assignment every 10 minutes (144 runs/day), accepts the recurring Cloud compute trade-off, and approved this comment in the submitted copy only.
-- Reviewers (Bill, 6 Dec 2026): talents with strong portfolios review other talents' task work in
-- every family, so tasks never wait on Bill. One "Reviewer" listing per task family; candidates pass
-- a trial (grade 5 past items, as strict as our bar or stricter; our grades are never shown); each
-- review job gets its own TF Work group chat (reviewer + talent + Tech Faculty) for feedback and
-- reworks; the reviewer's final grade /10 goes back on the SUB; the chat is then archived (kept,
-- read-only, never deleted). 1 in 10 graded items goes to a second reviewer as a spot check.
-- Per-review pay stays internal (desks/Reviews tab); listings show Contractor weekly/monthly pay.

-- 1) One listing per task family (src/lib/task-bank.ts TASK_FAMILIES).
INSERT INTO public.talent_roles
(slug, title, role_kind, company, city, country, is_remote, employment_type, summary, description,
 responsibilities, required_skills, nice_to_have, seniority, pay_text, openings, status, is_featured, auto_match_enabled)
SELECT r.slug, r.title, 'internal', 'Tech Faculty', NULL, 'Nigeria', true, 'contract',
  'Review and grade other talents'' ' || r.work || ' for Tech Faculty, give clear feedback, and help them get it right. Remote, flexible hours.',
  'Tech Faculty Reviewers check the work our talents deliver in ' || r.work || '. For each review you get a private Tech Faculty Work chat with the talent: you check the work against the brief, send clear feedback, ask for changes where needed, then give your final grade out of 10 with a one-line reason. Reviewers are experienced people with strong portfolios who hold work to a high standard. You start with a short trial (grading a few past pieces of work), and reviewers who pass get review jobs as they come in. Pay is per task, paid out weekly on Fridays: as a Contractor you can earn up to ₦20,000 a week (about ₦80,000 a month), and reviewers who grow to Pro and Expert earn more. Remote, flexible hours.',
  ARRAY['Check each piece of work against its brief within 48 hours',
        'Give the talent clear, kind, specific feedback in the review chat',
        'Ask for up to 3 rounds of changes where the work falls short',
        'Give a fair final grade out of 10 with a one-line reason'],
  r.skills,
  ARRAY['Years of professional experience in this field','A strong portfolio','Experience mentoring or managing others'],
  'senior',
  'Pay per task, paid out weekly: up to ₦20,000 a week (about ₦80,000 a month) as a Contractor. Grow to Pro and Expert for higher pay.',
  10, 'published', false, false
FROM (VALUES
  ('reviewer-development-testing', 'Reviewer, Development and Testing', 'development and testing work (websites, apps, bug reports and test runs)',
     ARRAY['Web development','Code review','Software testing','Bug reporting']),
  ('reviewer-design-video', 'Reviewer, Design and Video', 'design and video work (flyers, logos, edits, Reels and AI videos)',
     ARRAY['Graphic design','Video editing','Visual storytelling','Brand standards']),
  ('reviewer-sales-field', 'Reviewer, Sales and Field Work', 'sales and field work (leads, outreach, surveys and visits)',
     ARRAY['Sales','Lead qualification','Field operations','Reporting']),
  ('reviewer-admin-va', 'Reviewer, Admin and Virtual Assistance', 'admin and virtual assistant work (data entry, support replies, transcription)',
     ARRAY['Virtual assistance','Data accuracy','Customer support','Attention to detail']),
  ('reviewer-writing-social', 'Reviewer, Writing and Social Media', 'writing and social media work (posts, articles, captions and content plans)',
     ARRAY['Copywriting','Editing','Social media','SEO']),
  ('reviewer-community-moderation', 'Reviewer, Community and Moderation', 'community and moderation work (community posts, moderation and engagement)',
     ARRAY['Community management','Moderation','Communication','Judgement'])
) AS r(slug, title, work, skills)
ON CONFLICT (slug) DO NOTHING;

-- 2) Grades on each SUB. staff_grade = our own grade (from the sheet), used only for trials.
ALTER TABLE public.talent_submissions
  ADD COLUMN IF NOT EXISTS review_grade numeric,
  ADD COLUMN IF NOT EXISTS review_reason text,
  ADD COLUMN IF NOT EXISTS reviewed_by uuid,
  ADD COLUMN IF NOT EXISTS reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS staff_grade numeric;

-- 3) Reviewers, trials, jobs. All reads/writes go through the website server (service role).
CREATE TABLE IF NOT EXISTS public.talent_reviewers (
  user_id uuid NOT NULL,
  family text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused')),
  paused_reason text,
  approved_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, family)
);

CREATE TABLE IF NOT EXISTS public.review_trials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  family text NOT NULL,
  items uuid[] NOT NULL,                 -- 5 talent_submissions ids
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,   -- {submission_id: {grade, reason}}
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','passed','failed')),
  result jsonb,                          -- internal only: our grades vs theirs
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX IF NOT EXISTS review_trials_user_idx ON public.review_trials (user_id, family, created_at DESC);

CREATE TABLE IF NOT EXISTS public.review_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.talent_submissions(id) ON DELETE CASCADE,
  family text NOT NULL,
  kind text NOT NULL DEFAULT 'main' CHECK (kind IN ('main','spot')),
  reviewer_id uuid,                      -- null until a reviewer is free
  talent_user_id uuid,
  conversation_id uuid,                  -- TF Work group chat (main jobs only)
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','graded','expired','cancelled')),
  reworks integer NOT NULL DEFAULT 0,
  due_at timestamptz,
  grade numeric CHECK (grade IS NULL OR (grade >= 0 AND grade <= 10)),
  reason text,
  graded_at timestamptz,
  pay_synced boolean NOT NULL DEFAULT false,   -- graded job sent to the sheet's Reviews tab
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS review_jobs_reviewer_idx ON public.review_jobs (reviewer_id, status);
CREATE INDEX IF NOT EXISTS review_jobs_sub_idx ON public.review_jobs (submission_id);
CREATE UNIQUE INDEX IF NOT EXISTS review_jobs_one_open ON public.review_jobs (submission_id, kind) WHERE status = 'open';

ALTER TABLE public.talent_reviewers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_trials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_jobs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.talent_reviewers, public.review_trials, public.review_jobs FROM public, anon, authenticated;
GRANT ALL ON public.talent_reviewers, public.review_trials, public.review_jobs TO service_role;

-- Family of a task id, from the task bank.
CREATE OR REPLACE FUNCTION public.review_family(p_task text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT family FROM public.task_bank WHERE id = p_task LIMIT 1
$$;

-- 4) Assign waiting work to free reviewers and open each review chat. Runs every 10 minutes.
-- Waiting work = in review, not an AI-handled entry task, made after reviewers went live, no open job.
CREATE OR REPLACE FUNCTION public.app_review_tick()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  owner uuid := public.app_work_owner_id();
  j record;
  rv uuid;
  conv uuid;
  n integer := 0;
BEGIN
  -- Overdue jobs: the chat is archived and the work goes to another reviewer.
  FOR j IN SELECT id, conversation_id FROM public.review_jobs
            WHERE status = 'open' AND reviewer_id IS NOT NULL AND due_at < now() LOOP
    UPDATE public.review_jobs SET status = 'expired' WHERE id = j.id;
    IF j.conversation_id IS NOT NULL THEN
      INSERT INTO public.app_messages (conversation_id, sender_id, body, source, author_label)
      VALUES (j.conversation_id, owner, 'This review ran past its 48 hours, so it is moving to another reviewer. This chat is now closed.', 'app', 'Tech Faculty');
      UPDATE public.app_conversations SET archived_at = now() WHERE id = j.conversation_id;
    END IF;
  END LOOP;

  -- New main jobs for waiting work in families that have an active reviewer.
  INSERT INTO public.review_jobs (submission_id, family, kind, talent_user_id)
  SELECT s.id, public.review_family(s.task_id), 'main', tp.user_id
    FROM public.talent_submissions s
    LEFT JOIN public.talent_profiles tp ON tp.id = s.talent_profile_id
   WHERE s.status = 'in_review'
     AND s.created_at > timestamptz '2026-12-06 00:00+00'
     AND s.ai_status NOT IN ('pending','done')
     AND s.review_grade IS NULL
     AND public.review_family(s.task_id) IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.talent_reviewers r
                  WHERE r.family = public.review_family(s.task_id) AND r.status = 'active')
     AND NOT EXISTS (SELECT 1 FROM public.review_jobs x
                      WHERE x.submission_id = s.id AND x.kind = 'main' AND x.status IN ('open','graded'))
  ON CONFLICT DO NOTHING;

  -- Give every unassigned job (main or spot) to the free reviewer with the fewest open jobs.
  FOR j IN SELECT rj.id, rj.kind, rj.family, rj.talent_user_id, rj.submission_id, s.sub_id, s.task_title
             FROM public.review_jobs rj JOIN public.talent_submissions s ON s.id = rj.submission_id
            WHERE rj.status = 'open' AND rj.reviewer_id IS NULL
            ORDER BY rj.created_at LOOP
    SELECT r.user_id INTO rv
      FROM public.talent_reviewers r
     WHERE r.family = j.family AND r.status = 'active'
       AND r.user_id IS DISTINCT FROM j.talent_user_id
       -- a spot check never goes back to the first reviewer; an expired job never to the same one
       AND NOT EXISTS (SELECT 1 FROM public.review_jobs p
                        WHERE p.submission_id = j.submission_id AND p.reviewer_id = r.user_id)
       AND (SELECT count(*) FROM public.review_jobs o WHERE o.reviewer_id = r.user_id AND o.status = 'open') < 10
     ORDER BY (SELECT count(*) FROM public.review_jobs o WHERE o.reviewer_id = r.user_id AND o.status = 'open'),
              random()
     LIMIT 1;
    IF rv IS NULL THEN CONTINUE; END IF;

    conv := NULL;
    IF j.kind = 'main' AND j.talent_user_id IS NOT NULL THEN
      INSERT INTO public.app_conversations (kind, title, is_private, created_by)
      VALUES ('direct', 'Review ' || j.sub_id, true, owner)
      RETURNING id INTO conv;
      INSERT INTO public.app_conversation_members (conversation_id, user_id, role)
      VALUES (conv, owner, 'moderator'), (conv, rv, 'member'), (conv, j.talent_user_id, 'member')
      ON CONFLICT DO NOTHING;
      INSERT INTO public.app_messages (conversation_id, sender_id, body, source, author_label)
      VALUES (conv, owner,
        'Review chat for ' || j.sub_id || ' (' || j.task_title || '). <@tfw:' || rv || '> is your reviewer and <@tfw:' || j.talent_user_id || '> did the work. '
        || 'Reviewer: please check the work against the brief, share feedback here, and ask for changes if needed (up to 3 rounds) within 48 hours. '
        || 'When you are done, give the final grade out of 10 on your Reviews page: techfaculty.ng/talent/reviews. Tech Faculty can see this chat.',
        'app', 'Tech Faculty');
    END IF;
    UPDATE public.review_jobs
       SET reviewer_id = rv, conversation_id = conv, due_at = now() + interval '48 hours'
     WHERE id = j.id;
    n := n + 1;
  END LOOP;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.app_review_tick() FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.review_family(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.app_review_tick() TO service_role;
GRANT EXECUTE ON FUNCTION public.review_family(text) TO service_role;

SELECT cron.unschedule('app-review-tick') WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'app-review-tick');
SELECT cron.schedule('app-review-tick', '*/10 * * * *', $cron$ SELECT public.app_review_tick(); $cron$);
