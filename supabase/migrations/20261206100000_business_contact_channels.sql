-- Bill, 6 Dec 2026: ask every business where it wants us to keep in touch (WhatsApp, email,
-- Tech Faculty Work). Optional for businesses; WhatsApp is pre-ticked on the form.
alter table public.businesses add column if not exists contact_channels text[] not null default '{}';
alter table public.businesses add column if not exists email text;
