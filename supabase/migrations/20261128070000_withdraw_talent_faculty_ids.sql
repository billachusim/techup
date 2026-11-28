-- Withdraw Faculty IDs that were given to talent who never enrolled in a course
-- (Bill, 28 Nov 2026: Faculty IDs are for students only, given when the person
-- clicks Enrol). These 59 came from the old talent approval path (Sep to 20 Nov).
-- Rows are marked inactive, not deleted (deleting cascades), and any ID that
-- has an enrolment, class record or certificate is left alone.

CREATE TEMP TABLE withdraw_ids (faculty_id text PRIMARY KEY) ON COMMIT DROP;
INSERT INTO withdraw_ids (faculty_id) VALUES
  ('TF-MEDIA-ONL-1126-0003'),
  ('TF-DATA-ONL-1126-0009'),
  ('TF-GEN-ONL-1126-0044'),
  ('TF-MEDIA-ONL-1126-0002'),
  ('TF-GEN-ONL-1126-0038'),
  ('TF-GEN-ONL-1126-0037'),
  ('TF-GEN-ONL-0926-0003'),
  ('TF-AI-ONL-1026-0003'),
  ('TF-GEN-ONL-1126-0036'),
  ('TF-GEN-ONL-1126-0035'),
  ('TF-GEN-ONL-1126-0034'),
  ('TF-WEBDEV-ONL-1126-0004'),
  ('TF-DESIGN-ONL-1126-0004'),
  ('TF-GEN-ONL-1126-0033'),
  ('TF-GEN-ONL-1126-0032'),
  ('TF-MKTG-ONL-1026-0001'),
  ('TF-AI-ONL-1126-0011'),
  ('TF-CYSEC-ONL-1026-0001'),
  ('TF-AI-ONL-1126-0010'),
  ('TF-GEN-ONL-1126-0031'),
  ('TF-MEDIA-ONL-0926-0006'),
  ('TF-AI-ONL-0926-0004'),
  ('TF-DATA-ONL-1126-0008'),
  ('TF-DATA-ONL-1126-0007'),
  ('TF-AI-ONL-1126-0009'),
  ('TF-MEDIA-ONL-1126-0001'),
  ('TF-AI-ONL-1126-0008'),
  ('TF-DATA-ONL-1126-0006'),
  ('TF-CYSEC-ONL-1126-0003'),
  ('TF-MEDIA-ONL-0926-0005'),
  ('TF-AI-ONL-1126-0007'),
  ('TF-DATA-ONL-1126-0005'),
  ('TF-AI-ONL-1126-0006'),
  ('TF-MKTG-ONL-1126-0001'),
  ('TF-AI-ONL-1126-0005'),
  ('TF-AI-ONL-1026-0002'),
  ('TF-AI-ONL-1126-0004'),
  ('TF-DATA-ONL-1126-0004'),
  ('TF-AI-ONL-1126-0003'),
  ('TF-AI-ONL-1126-0002'),
  ('TF-DATA-ONL-1126-0002'),
  ('TF-AI-ONL-1126-0001'),
  ('TF-WEBDEV-ONL-1126-0003'),
  ('TF-AI-ONL-1026-0001'),
  ('TF-DESIGN-ONL-1026-0001'),
  ('TF-DATA-ONL-0926-0006'),
  ('TF-AI-ONL-0926-0003'),
  ('TF-DESIGN-ONL-0926-0010'),
  ('TF-WEBDEV-ONL-0926-0005'),
  ('TF-AI-ONL-0926-0002'),
  ('TF-MEDIA-ONL-0926-0002'),
  ('TF-MEDIA-ONL-0926-0003'),
  ('TF-MEDIA-ONL-0926-0004'),
  ('TF-MEDIA-ONL-0926-0001'),
  ('TF-PDM-ONL-0926-0001'),
  ('TF-MKTG-ONL-0926-0001'),
  ('TF-AI-ONL-0926-0001'),
  ('TF-CYSEC-ONL-0926-0001'),
  ('TF-DESIGN-ONL-0926-0009')
ON CONFLICT DO NOTHING;

DELETE FROM withdraw_ids w
WHERE EXISTS (SELECT 1 FROM public.enrollments e WHERE e.faculty_id = w.faculty_id)
   OR EXISTS (SELECT 1 FROM public.course_enrollments c WHERE c.faculty_id = w.faculty_id)
   OR EXISTS (SELECT 1 FROM public.certificates c WHERE c.faculty_id = w.faculty_id);

UPDATE public.talent_profiles SET faculty_id = NULL, updated_at = now()
WHERE faculty_id IN (SELECT faculty_id FROM withdraw_ids);

UPDATE public.profiles SET faculty_id = NULL, updated_at = now()
WHERE faculty_id IN (SELECT faculty_id FROM withdraw_ids);

UPDATE public.faculty_ids SET status = 'inactive', updated_at = now()
WHERE faculty_id IN (SELECT faculty_id FROM withdraw_ids);

-- A new account must never pick up a withdrawn ID by matching email.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  existing_faculty text;
  talent_faculty text;
BEGIN
  SELECT faculty_id INTO existing_faculty
  FROM public.faculty_ids
  WHERE lower(email) = lower(coalesce(NEW.email, ''))
    AND status <> 'inactive'
  ORDER BY created_at
  LIMIT 1;

  UPDATE public.talent_profiles
  SET user_id = NEW.id, updated_at = now()
  WHERE user_id IS NULL
    AND lower(coalesce(email, '')) = lower(coalesce(NEW.email, ''))
    AND coalesce(NEW.email, '') <> '';

  SELECT faculty_id INTO talent_faculty
  FROM public.talent_profiles
  WHERE user_id = NEW.id AND faculty_id IS NOT NULL
  LIMIT 1;

  INSERT INTO public.profiles (id, name, email, phone, faculty_id)
  VALUES (
    NEW.id,
    coalesce(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', ''),
    coalesce(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'phone',
    coalesce(existing_faculty, talent_faculty)
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$function$;
