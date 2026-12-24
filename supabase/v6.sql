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
