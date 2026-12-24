-- Pretty Fingers schema v2. Run once in the Supabase SQL editor, then run seed.sql.
-- Money is stored in kobo (₦1 = 100 kobo). Times are timestamptz (UTC); the site shows Africa/Lagos.
create extension if not exists pgcrypto;
create extension if not exists btree_gist;

create table public.admins (user_id uuid primary key references auth.users on delete cascade);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.admins where user_id = auth.uid()) $$;

-- ---------- Catalogue (everything here is editable from the admin dashboard) ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null, name text not null, tagline text, body text, best_for text,
  image_url text, mood text not null default 'petal',
  sort_order int not null default 0, active boolean not null default true
);
create table public.sub_services (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories on delete cascade,
  slug text not null, name text not null, description text, image_url text,
  kind text not null default 'salon' check (kind in ('salon','home')),
  price_kobo int not null check (price_kobo >= 0),
  duration_min int not null check (duration_min > 0),
  buffer_min int not null default 0,
  payment_options text[] not null default '{full,deposit,at_salon}',
  deposit_percent int not null default 30 check (deposit_percent between 1 and 100),
  sort_order int not null default 0, active boolean not null default true,
  unique (category_id, slug)
);
create table public.service_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null, transport_fee_kobo int not null default 0,
  needs_approval boolean not null default false, active boolean not null default true
);
create table public.working_hours (
  weekday int primary key check (weekday between 0 and 6), -- 0 = Sunday
  is_open boolean not null default true, open time not null default '09:00', close time not null default '18:00'
);
create table public.blackout_dates (date date primary key, reason text);
create table public.business_settings (
  id int primary key default 1 check (id = 1),
  slot_interval_min int not null default 30, min_notice_hours int not null default 3, max_advance_days int not null default 45,
  grace_minutes int not null default 20, change_window_hours int not null default 24, travel_buffer_min int not null default 30,
  salon_open boolean not null default true, home_open boolean not null default true
);
create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null, percent_off int check (percent_off between 1 and 100), amount_off_kobo int,
  starts_at timestamptz, expires_at timestamptz, usage_limit int, used_count int not null default 0,
  sub_service_ids uuid[], active boolean not null default true
);

-- ---------- Customers ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '', phone text, marketing_consent boolean not null default false,
  created_at timestamptz not null default now()
);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, phone, marketing_consent)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'phone', coalesce((new.raw_user_meta_data->>'marketing_consent')::boolean, false));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- Bookings, payments, reviews ----------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null,
  user_id uuid not null references auth.users,
  sub_service_id uuid not null references public.sub_services,
  kind text not null check (kind in ('salon','home')),
  area_id uuid references public.service_areas, address text,
  starts_at timestamptz not null, ends_at timestamptz not null, -- ends_at includes preparation and travel buffers
  status text not null default 'pending' check (status in ('pending','awaiting_approval','confirmed','completed','cancelled','no_show','expired')),
  payment_option text not null check (payment_option in ('full','deposit','at_salon')),
  service_kobo int not null, transport_kobo int not null default 0, discount_kobo int not null default 0, total_kobo int not null,
  promo_id uuid references public.promotions, phone text, notes text,
  created_at timestamptz not null default now(),
  constraint no_overlap exclude using gist (tstzrange(starts_at, ends_at) with &&) where (status in ('pending','awaiting_approval','confirmed'))
);
create index on public.bookings (user_id, starts_at desc);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings on delete cascade,
  paystack_reference text unique,
  kind text not null check (kind in ('full','deposit','balance','refund')),
  amount_kobo int not null,
  status text not null default 'initiated' check (status in ('initiated','success','failed','abandoned','refunded')),
  method text not null default 'paystack' check (method in ('paystack','cash','transfer')),
  created_at timestamptz not null default now()
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid unique references public.bookings on delete set null,
  user_id uuid not null references auth.users,
  author_name text not null, rating int not null check (rating between 1 and 5), body text not null,
  approved boolean not null default false, created_at timestamptz not null default now()
);

-- ---------- Row Level Security ----------
do $$ declare t text; begin
  foreach t in array array['admins','categories','sub_services','service_areas','working_hours','blackout_dates','business_settings','promotions','profiles','bookings','payments','reviews']
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

create policy "read categories" on public.categories for select using (active);
create policy "read sub_services" on public.sub_services for select using (active);
create policy "read areas" on public.service_areas for select using (active);
create policy "read hours" on public.working_hours for select using (true);
create policy "read blackout" on public.blackout_dates for select using (true);
create policy "read settings" on public.business_settings for select using (true);
create policy "read approved reviews" on public.reviews for select using (approved);

-- Customers see only their own records. Bookings, payments and reviews are WRITTEN by server routes using the service role.
create policy "own profile read" on public.profiles for select using (id = auth.uid());
create policy "own profile update" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "own bookings" on public.bookings for select using (user_id = auth.uid());
create policy "own payments" on public.payments for select using (booking_id in (select id from public.bookings where user_id = auth.uid()));
create policy "own reviews" on public.reviews for select using (user_id = auth.uid());

do $$ declare t text; begin
  foreach t in array array['categories','sub_services','service_areas','working_hours','blackout_dates','business_settings','promotions','profiles','bookings','payments','reviews']
  loop execute format('create policy "admin all %1$s" on public.%1$I for all using (public.is_admin()) with check (public.is_admin())', t); end loop;
end $$;
create policy "admin read admins" on public.admins for select using (public.is_admin());
-- v3: admin dashboard, reminders, gallery, site content, mandatory phone number.
-- Fresh install: schema.sql already includes this. Upgrading from v2: run only this file.
alter table public.profiles add column if not exists email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if length(regexp_replace(coalesce(new.raw_user_meta_data->>'phone', ''), '[^0-9]', '', 'g')) < 7 then
    raise exception 'A phone number is required to create an account.';
  end if;
  insert into public.profiles (id, email, full_name, phone, marketing_consent)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'phone', coalesce((new.raw_user_meta_data->>'marketing_consent')::boolean, false));
  return new;
end $$;

-- bookings and reviews point at profiles so the dashboard can join customer details
alter table public.bookings drop constraint if exists bookings_user_id_fkey;
alter table public.bookings add constraint bookings_user_id_fkey foreign key (user_id) references public.profiles(id);
alter table public.reviews drop constraint if exists reviews_user_id_fkey;
alter table public.reviews add constraint reviews_user_id_fkey foreign key (user_id) references public.profiles(id);

alter table public.reviews add column if not exists service_name text;
alter table public.bookings add column if not exists reminded_24h boolean not null default false;
alter table public.bookings add column if not exists reminded_2h boolean not null default false;
alter table public.bookings add column if not exists hold_until timestamptz; -- set when an approved booking is waiting for payment
alter table public.business_settings add column if not exists last_export_at timestamptz;

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  image_url text not null, width int not null, height int not null, caption text,
  tags text[] not null default '{}', featured boolean not null default false,
  sort_order int not null default 0, active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists public.site_content (
  id int primary key default 1 check (id = 1),
  whatsapp text, phone text, address text, hours_text text, instagram text, facebook text, tiktok text,
  owner_name text, owner_title text, owner_bio text, owner_story text, owner_photo_url text
);
alter table public.gallery_items enable row level security;
alter table public.site_content enable row level security;
create policy "read gallery" on public.gallery_items for select using (active);
create policy "read site content" on public.site_content for select using (true);
create policy "admin all gallery_items" on public.gallery_items for all using (public.is_admin()) with check (public.is_admin());
create policy "admin all site_content" on public.site_content for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict do nothing;
create policy "public read media" on storage.objects for select using (bucket_id = 'media');
-- uploads are made by the dashboard's server code using the service role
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
-- Newer Supabase projects no longer grant table access to the API roles automatically.
-- Without these grants you get "permission denied for table ..." even though RLS policies exist.
-- Safe to run more than once. Row Level Security still decides which rows each person can see.
grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;

-- public catalogue, opening hours, approved reviews, site content
grant select on public.categories, public.sub_services, public.service_areas, public.working_hours, public.blackout_dates,
  public.business_settings, public.gallery_items, public.site_content to anon, authenticated;
grant select on public.reviews to anon, authenticated;

-- signed-in customers: their own rows (RLS restricts to the owner)
grant select on public.profiles, public.bookings, public.booking_items, public.payments to authenticated;
grant update on public.profiles to authenticated;

alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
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

-- v6: blocked time, birthday/loyalty/referral, offline orders, policy settings, contact details.
-- Fresh install: schema.sql already includes this. Already on v5? Run only this file.

-- ---------- blocked time (lunch, personal appointments) ----------
create table if not exists public.time_blocks (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('once','daily')),
  date date, start_time time not null, end_time time not null,
  weekdays int[], reason text, active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.time_blocks enable row level security;
drop policy if exists "read time blocks" on public.time_blocks; drop policy if exists "admin all time_blocks" on public.time_blocks;
create policy "read time blocks" on public.time_blocks for select using (active);
create policy "admin all time_blocks" on public.time_blocks for all using (public.is_admin()) with check (public.is_admin());

-- ---------- customers: birthday, referral ----------
alter table public.profiles add column if not exists birth_month int check (birth_month between 1 and 12);
alter table public.profiles add column if not exists birth_day int check (birth_day between 1 and 31);
alter table public.profiles add column if not exists referral_code text unique;
alter table public.profiles add column if not exists referred_by uuid references public.profiles(id);
alter table public.profiles add column if not exists birthday_emailed_year int;
update public.profiles set referral_code = upper(substr(md5(id::text || 'pf'), 1, 6)) where referral_code is null;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare ref uuid; code text;
begin
  if length(regexp_replace(coalesce(new.raw_user_meta_data->>'phone', ''), '[^0-9]', '', 'g')) < 7 then
    raise exception 'A phone number is required to create an account.';
  end if;
  select id into ref from public.profiles where referral_code = upper(nullif(trim(new.raw_user_meta_data->>'ref'), ''));
  loop
    code := upper(substr(md5(random()::text || new.id::text), 1, 6));
    exit when not exists (select 1 from public.profiles where referral_code = code);
  end loop;
  insert into public.profiles (id, email, full_name, phone, marketing_consent, birth_month, birth_day, referral_code, referred_by)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''), new.raw_user_meta_data->>'phone',
    coalesce((new.raw_user_meta_data->>'marketing_consent')::boolean, false),
    nullif(new.raw_user_meta_data->>'birth_month', '')::int, nullif(new.raw_user_meta_data->>'birth_day', '')::int, code, ref);
  return new;
end $$;

-- ---------- bookings: walk-in / offline records ----------
alter table public.bookings alter column user_id drop not null;
alter table public.bookings alter column sub_service_id drop not null;
alter table public.bookings add column if not exists source text not null default 'online';
alter table public.bookings add column if not exists guest_name text;
alter table public.bookings add column if not exists guest_phone text;
alter table public.bookings add column if not exists offer text;
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('paystack','cash','transfer','pos'));

-- ---------- settings: rewards and the client's booking policy as defaults ----------
alter table public.business_settings add column if not exists birthday_enabled boolean not null default true;
alter table public.business_settings add column if not exists birthday_percent int not null default 15;
alter table public.business_settings add column if not exists loyalty_enabled boolean not null default true;
alter table public.business_settings add column if not exists loyalty_visits int not null default 5;
alter table public.business_settings add column if not exists loyalty_percent int not null default 20;
alter table public.business_settings add column if not exists referral_enabled boolean not null default true;
alter table public.business_settings add column if not exists referral_new_percent int not null default 10;
alter table public.business_settings add column if not exists referral_reward_percent int not null default 15;
alter table public.business_settings add column if not exists late_change_rule text not null default 'new_deposit' check (late_change_rule in ('new_deposit','percent_fee'));
alter table public.business_settings add column if not exists late_arrival_fee_kobo int not null default 300000;
alter table public.business_settings add column if not exists design_change_min_kobo int not null default 50000;
alter table public.business_settings add column if not exists design_change_max_kobo int not null default 200000;
alter table public.business_settings add column if not exists repair_window_hours int not null default 72;
alter table public.business_settings add column if not exists deposit_non_refundable boolean not null default true;
alter table public.business_settings add column if not exists default_deposit_percent int not null default 30;
alter table public.business_settings add column if not exists policy_notes text;
update public.business_settings set grace_minutes = 15 where id = 1 and grace_minutes = 20;
-- policy: a deposit secures every appointment, so "pay at the appointment" is off by default (switch it on per service if you wish)
alter table public.sub_services alter column payment_options set default '{full,deposit}';
update public.sub_services set payment_options = '{full,deposit}' where payment_options = '{full,deposit,at_salon}';

-- ---------- business details and Rosemary's profile (only fills in blanks) ----------
insert into public.site_content (id,whatsapp,phone,address,hours_text,instagram,facebook,owner_name,owner_title,owner_bio,owner_story,owner_photo_url) values (1,$q$+234 810 252 0404$q$,$q$+234 810 252 0404$q$,$q$DBB Plaza, 1st Avenue, Gwarinpa, Abuja$q$,$q$Mon – Sat · 9am – 6pm$q$,$q$https://www.instagram.com/prettyfingers_rm/$q$,$q$https://web.facebook.com/people/Pretty-Fingers/61558964632348/$q$,$q$Rosemary$q$,$q$Founder and lead nail technician$q$,$q$I'm Rosemary, a nail technician with over four years of experience and 200+ clients served.$q$,$q$I've always been a creative at heart, drawn to making things, fixing things, exploring ideas and finding beauty in the details. My journey into nail artistry began shortly after my NYSC programme, when I travelled to Ondo State to learn the craft. What started as an interest has grown into a passion that I've consistently nurtured over the years, and I'm proud of how far I've come and how much I've grown.

With a background in History Education, I believe patience is one of the most valuable qualities I bring into my work. Teaching has taught me the importance of taking things one step at a time, understanding individual needs and never rushing the learning process. I carry that same patience into my nail artistry and when training my students.

I am particularly passionate about the craft behind beautiful nails. From proper preparation to extension application, shaping, design and the smallest finishing details, I believe every step matters. I take my time, pay attention to the details and constantly challenge myself to improve and surpass my own expectations.

Above all, my greatest satisfaction comes from seeing women leave my chair happy, confident and excited about their nails. Knowing that I've played a part in making someone feel good about herself is what makes this journey so rewarding.

Today, I'm based in Abuja, where I continue to grow, create and share my passion through Pretty Fingers.

For me, it's never just about the finished set. It's about the care, patience and artistry behind every detail.$q$,$q$/images/rosemary.webp$q$)
  on conflict (id) do update set whatsapp = coalesce(nullif(site_content.whatsapp, ''), excluded.whatsapp), phone = coalesce(nullif(site_content.phone, ''), excluded.phone), address = coalesce(nullif(site_content.address, ''), excluded.address), hours_text = coalesce(nullif(site_content.hours_text, ''), excluded.hours_text), instagram = coalesce(nullif(site_content.instagram, ''), excluded.instagram), facebook = coalesce(nullif(site_content.facebook, ''), excluded.facebook), owner_name = coalesce(nullif(site_content.owner_name, ''), excluded.owner_name), owner_title = coalesce(nullif(site_content.owner_title, ''), excluded.owner_title), owner_bio = coalesce(nullif(site_content.owner_bio, ''), excluded.owner_bio), owner_story = coalesce(nullif(site_content.owner_story, ''), excluded.owner_story), owner_photo_url = coalesce(nullif(site_content.owner_photo_url, ''), excluded.owner_photo_url);

grant all on all tables in schema public to service_role;
grant select on public.time_blocks to anon, authenticated;

-- customers may only change their own contact details and set (not change) their birthday; referral links and codes are protected
revoke update on public.profiles from authenticated;
grant update (full_name, phone, marketing_consent, birth_month, birth_day) on public.profiles to authenticated;
create or replace function public.lock_birthday() returns trigger language plpgsql as $$
begin
  if old.birth_month is not null then new.birth_month := old.birth_month; end if;
  if old.birth_day is not null then new.birth_day := old.birth_day; end if;
  return new;
end $$;
drop trigger if exists profiles_lock_birthday on public.profiles;
create trigger profiles_lock_birthday before update on public.profiles for each row execute function public.lock_birthday();

-- v7: business email, sharper owner photo.
alter table public.site_content add column if not exists email text;
update public.site_content set email = 'prettyfingersrm14@gmail.com' where coalesce(email, '') = '';
update public.site_content set owner_photo_url = '/images/rosemary-hd.webp' where owner_photo_url = '/images/rosemary.webp';
