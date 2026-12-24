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
