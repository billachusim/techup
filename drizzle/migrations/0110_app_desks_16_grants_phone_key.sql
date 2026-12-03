REVOKE ALL ON FUNCTION public.app_desks_for(uuid), public.app_ensure_desk(uuid, text), public.app_ensure_claim_chat(uuid),
  public.app_post_system(uuid, text, text, text, text, timestamptz, uuid), public.app_on_claim_change(),
  public.app_on_payout_change(), public.app_weekly_work_check() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.app_open_desk(text), public.app_open_support(), public.app_open_my_desks(),
  public.app_my_conversations(), public.app_chat_messages(uuid, timestamptz, integer), public.app_set_data_consent(boolean),
  public.app_my_settings(), public.app_set_staff_desk(uuid, text, boolean), public.app_staff_desk_list(),
  public.app_staff_open_desk(uuid, text), public.app_import_history(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.app_open_desk(text), public.app_open_support(), public.app_open_my_desks(),
  public.app_my_conversations(), public.app_chat_messages(uuid, timestamptz, integer), public.app_set_data_consent(boolean),
  public.app_my_settings(), public.app_set_staff_desk(uuid, text, boolean), public.app_staff_desk_list(),
  public.app_staff_open_desk(uuid, text), public.app_import_history(jsonb) TO authenticated;

CREATE OR REPLACE FUNCTION public.app_phone_key(p text)
RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT nullif(right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 10), '')
$$;