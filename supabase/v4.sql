-- v4: multi-service / multi-person bookings, late-change fee, approval switch, profile backfill.
-- Fresh install: schema.sql already includes this. Already on v3? Run only this file.
create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  sub_service_id uuid references public.sub_services,
  name text not null, quantity int not null default 1 check (quantity between 1 and 10),
  unit_price_kobo int not null, duration_min int not null
);
alter table public.booking_items enable row level security;
drop policy if exists "own booking items" on public.booking_items;
drop policy if exists "admin all booking_items" on public.booking_items;
create policy "own booking items" on public.booking_items for select using (booking_id in (select id from public.bookings where user_id = auth.uid()));
create policy "admin all booking_items" on public.booking_items for all using (public.is_admin()) with check (public.is_admin());

alter table public.bookings add column if not exists title text;
alter table public.bookings add column if not exists party_size int not null default 1;
alter table public.bookings add column if not exists pay_now_kobo int not null default 0;
alter table public.bookings add column if not exists late_fee_kobo int not null default 0;
update public.bookings b set title = s.name from public.sub_services s where s.id = b.sub_service_id and b.title is null;
insert into public.booking_items (booking_id, sub_service_id, name, quantity, unit_price_kobo, duration_min)
  select b.id, s.id, s.name, 1, b.service_kobo, s.duration_min from public.bookings b join public.sub_services s on s.id = b.sub_service_id
  where not exists (select 1 from public.booking_items i where i.booking_id = b.id);

alter table public.business_settings add column if not exists home_requires_approval boolean not null default false;
alter table public.business_settings add column if not exists late_change_fee_percent int not null default 10;

-- make sure every account has a profile, and fill in name/phone from the sign-up details
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
insert into public.profiles (id, email, full_name, phone, marketing_consent)
  select u.id, u.email, coalesce(u.raw_user_meta_data->>'full_name', ''), u.raw_user_meta_data->>'phone', coalesce((u.raw_user_meta_data->>'marketing_consent')::boolean, false)
  from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id);
update public.profiles p set
  full_name = coalesce(nullif(p.full_name, ''), u.raw_user_meta_data->>'full_name', ''),
  phone = coalesce(nullif(p.phone, ''), u.raw_user_meta_data->>'phone'),
  email = coalesce(p.email, u.email)
  from auth.users u where u.id = p.id and (coalesce(p.full_name, '') = '' or coalesce(p.phone, '') = '' or p.email is null);
