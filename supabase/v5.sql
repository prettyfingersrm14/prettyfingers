-- v5: reference photos, shorter unpaid hold, change history, follow-ups, mailing queue.
-- Fresh install: schema.sql already includes this. Already on v4? Run only this file.
alter table public.bookings add column if not exists reference_photos text[] not null default '{}';
alter table public.bookings add column if not exists followed_up_at timestamptz;
alter table public.business_settings add column if not exists hold_minutes int not null default 15;

create table if not exists public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  kind text not null, reason text, details text,
  old_starts_at timestamptz, new_starts_at timestamptz, fee_kobo int,
  created_at timestamptz not null default now()
);
create table if not exists public.mail_queue (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null, to_email text not null, to_name text, subject text not null, payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','sent','failed','cancelled')),
  attempts int not null default 0, error text,
  created_at timestamptz not null default now(), sent_at timestamptz
);
create index if not exists mail_queue_pending on public.mail_queue (status, created_at);
create table if not exists public.mail_log (
  id uuid primary key default gen_random_uuid(), to_email text, kind text, sent_at timestamptz not null default now()
);
create index if not exists mail_log_sent on public.mail_log (sent_at);

alter table public.booking_events enable row level security;
alter table public.mail_queue enable row level security;
alter table public.mail_log enable row level security;
drop policy if exists "own booking events" on public.booking_events;
create policy "own booking events" on public.booking_events for select using (booking_id in (select id from public.bookings where user_id = auth.uid()));
drop policy if exists "admin all booking_events" on public.booking_events;
create policy "admin all booking_events" on public.booking_events for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin all mail_queue" on public.mail_queue;
create policy "admin all mail_queue" on public.mail_queue for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin all mail_log" on public.mail_log;
create policy "admin all mail_log" on public.mail_log for all using (public.is_admin()) with check (public.is_admin());

grant all on all tables in schema public to service_role;
grant select on public.booking_events to authenticated;
