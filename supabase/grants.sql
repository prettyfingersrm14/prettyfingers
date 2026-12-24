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
