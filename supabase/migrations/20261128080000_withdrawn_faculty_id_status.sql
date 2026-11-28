-- Give withdrawn talent Faculty IDs their own status, so the admin student list
-- hides only those 59 and keeps showing any row that was already 'inactive'.
ALTER TABLE public.faculty_ids DROP CONSTRAINT IF EXISTS valid_status;
ALTER TABLE public.faculty_ids ADD CONSTRAINT valid_status
  CHECK (status IN ('pending', 'active', 'inactive', 'withdrawn'));

UPDATE public.faculty_ids SET status = 'withdrawn', updated_at = now()
WHERE status = 'inactive'
  AND faculty_id IN (
    'TF-MEDIA-ONL-1126-0003',
    'TF-DATA-ONL-1126-0009',
    'TF-GEN-ONL-1126-0044',
    'TF-MEDIA-ONL-1126-0002',
    'TF-GEN-ONL-1126-0038',
    'TF-GEN-ONL-1126-0037',
    'TF-GEN-ONL-0926-0003',
    'TF-AI-ONL-1026-0003',
    'TF-GEN-ONL-1126-0036',
    'TF-GEN-ONL-1126-0035',
    'TF-GEN-ONL-1126-0034',
    'TF-WEBDEV-ONL-1126-0004',
    'TF-DESIGN-ONL-1126-0004',
    'TF-GEN-ONL-1126-0033',
    'TF-GEN-ONL-1126-0032',
    'TF-MKTG-ONL-1026-0001',
    'TF-AI-ONL-1126-0011',
    'TF-CYSEC-ONL-1026-0001',
    'TF-AI-ONL-1126-0010',
    'TF-GEN-ONL-1126-0031',
    'TF-MEDIA-ONL-0926-0006',
    'TF-AI-ONL-0926-0004',
    'TF-DATA-ONL-1126-0008',
    'TF-DATA-ONL-1126-0007',
    'TF-AI-ONL-1126-0009',
    'TF-MEDIA-ONL-1126-0001',
    'TF-AI-ONL-1126-0008',
    'TF-DATA-ONL-1126-0006',
    'TF-CYSEC-ONL-1126-0003',
    'TF-MEDIA-ONL-0926-0005',
    'TF-AI-ONL-1126-0007',
    'TF-DATA-ONL-1126-0005',
    'TF-AI-ONL-1126-0006',
    'TF-MKTG-ONL-1126-0001',
    'TF-AI-ONL-1126-0005',
    'TF-AI-ONL-1026-0002',
    'TF-AI-ONL-1126-0004',
    'TF-DATA-ONL-1126-0004',
    'TF-AI-ONL-1126-0003',
    'TF-AI-ONL-1126-0002',
    'TF-DATA-ONL-1126-0002',
    'TF-AI-ONL-1126-0001',
    'TF-WEBDEV-ONL-1126-0003',
    'TF-AI-ONL-1026-0001',
    'TF-DESIGN-ONL-1026-0001',
    'TF-DATA-ONL-0926-0006',
    'TF-AI-ONL-0926-0003',
    'TF-DESIGN-ONL-0926-0010',
    'TF-WEBDEV-ONL-0926-0005',
    'TF-AI-ONL-0926-0002',
    'TF-MEDIA-ONL-0926-0002',
    'TF-MEDIA-ONL-0926-0003',
    'TF-MEDIA-ONL-0926-0004',
    'TF-MEDIA-ONL-0926-0001',
    'TF-PDM-ONL-0926-0001',
    'TF-MKTG-ONL-0926-0001',
    'TF-AI-ONL-0926-0001',
    'TF-CYSEC-ONL-0926-0001',
    'TF-DESIGN-ONL-0926-0009'
  )
  AND NOT EXISTS (SELECT 1 FROM public.enrollments e WHERE e.faculty_id = faculty_ids.faculty_id)
  AND NOT EXISTS (SELECT 1 FROM public.course_enrollments c WHERE c.faculty_id = faculty_ids.faculty_id)
  AND NOT EXISTS (SELECT 1 FROM public.certificates c WHERE c.faculty_id = faculty_ids.faculty_id);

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
    AND status NOT IN ('inactive', 'withdrawn')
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
