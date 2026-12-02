-- Businesses we have supported (Finance Master "Businesses supported" tab, Bill 2 Dec 2026).
-- Filled only by the Finance Master sync (/api/businesses-sync, service role). Feeds the
-- "businesses supported" proof box. No public access: the site reads it server-side.
create table if not exists public.supported_businesses (
  name text primary key,
  kind text not null default 'client',
  updated_at timestamptz not null default now()
);
alter table public.supported_businesses enable row level security;
