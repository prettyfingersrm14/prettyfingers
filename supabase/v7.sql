-- v7: business email, sharper owner photo.
alter table public.site_content add column if not exists email text;
update public.site_content set email = 'prettyfingersrm14@gmail.com' where coalesce(email, '') = '';
update public.site_content set owner_photo_url = '/images/rosemary-hd.webp' where owner_photo_url = '/images/rosemary.webp';
