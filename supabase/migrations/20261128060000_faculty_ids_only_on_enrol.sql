-- Faculty IDs are for students only, given when the person clicks Enrol on a
-- course (free or paid) (Bill, 28 Nov 2026). The old talent path that minted a
-- Faculty ID from a talent profile is closed for good: nobody may call it.
REVOKE EXECUTE ON FUNCTION public.issue_talent_faculty_id(uuid) FROM PUBLIC, anon, authenticated;
