-- Bill, 6 Dec 2026: optional sign-in with a Tech Faculty ID plus the account's password.
-- Talent ID (TF + 8), Faculty ID (enrolled students, TF-...-0001) or Business ID (BZ + 8).
-- Only the server route /api/public/id-sign-in calls this (service role), with attempt lockout.

create table if not exists public.app_id_signin_attempts (
  id bigserial primary key,
  key text not null,
  ok boolean not null default false,
  at timestamptz not null default now()
);
create index if not exists app_id_signin_attempts_key_at on public.app_id_signin_attempts (key, at desc);
alter table public.app_id_signin_attempts enable row level security;
revoke all on public.app_id_signin_attempts from public, anon, authenticated;

create or replace function public.app_email_for_signin_id(p_id text)
returns text
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v text := upper(regexp_replace(coalesce(p_id, ''), '\s', '', 'g'));
  uid uuid;
  em text;
  n int;
begin
  if v ~ '^TF[0-9A-F]{8}$' then
    -- Talent ID: the first 8 hex digits of the talent profile id (unique match only).
    select count(*), min(user_id::text)::uuid into n, uid
      from public.talent_profiles
     where upper(left(replace(id::text, '-', ''), 8)) = substr(v, 3) and user_id is not null;
    if n <> 1 then uid := null; end if;
  elsif v ~ '^BZ[0-9A-F]{8}$' then
    -- Business ID: the business's own account, else the account with the business email.
    select count(*), min(user_id::text)::uuid, min(lower(email)) into n, uid, em
      from public.businesses
     where upper(left(replace(id::text, '-', ''), 8)) = substr(v, 3);
    if n <> 1 then uid := null; em := null; end if;
    if uid is null and em is not null then
      select id into uid from auth.users where lower(email) = em limit 1;
    end if;
    em := null;
  elsif v ~ '^TF-[A-Z0-9-]+$' then
    -- Faculty ID: enrolled students only; withdrawn or inactive IDs never sign in.
    select p.id into uid
      from public.profiles p
      join public.faculty_ids f on upper(f.faculty_id) = upper(p.faculty_id)
     where upper(p.faculty_id) = v and f.status in ('active', 'pending')
     limit 1;
  end if;
  if uid is null then return null; end if;
  select lower(email) into em from auth.users where id = uid;
  return em;
end;
$$;

revoke all on function public.app_email_for_signin_id(text) from public, anon, authenticated;
grant execute on function public.app_email_for_signin_id(text) to service_role;
