-- Starter content. Everything here is placeholder and editable later.

insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values ('manicure','Manicure','The quiet classic','Shaping, cuticle care and a clean, glossy finish. For hands that look looked-after without announcing it.','Weekdays, interviews, everyday elegance','/images/svc-manicure.webp','petal',0);
insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values ('gel','Gel','Colour that keeps its shine','A glass-like finish that stays flawless through weeks of typing, cooking and carrying shopping.','Anyone who wants it to simply last','/images/svc-gel.webp','gel',1);
insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values ('acrylic','Acrylic','Length, shape, structure','Sculpted to the shape you''ve been screenshotting: coffin, almond, stiletto. Strong enough to live in.','Occasions, statements, big plans','/images/svc-acrylic.webp','acrylic',2);
insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values ('nail-art','Nail art','Small paintings, worn daily','Fine gold lines, pressed flowers, pearls. Bring a picture or a mood and we''ll draw the rest.','Weddings, birthdays, just because','/images/svc-nailart.webp','art',3);
insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values ('pedicure','Pedicure','Slow down, starting at the feet','A warm soak, a flawless polish, and a massage that lasts a little longer than you expected.','Rest days and holiday prep','/images/svc-pedicure.webp','pedi',4);
insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values ('home','At your place','The studio, at your sofa','We bring the kit, the lamp and the calm. You bring the playlist. The travel fee is shown before you commit.','Busy weeks, new mums, hosting day','/images/svc-home.webp','home',5);
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'classic-manicure','Classic manicure','Shaping, cuticle care and a clean polish.','/images/svc-manicure.webp','salon',800000,45,15,0 from public.categories where slug='manicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'spa-manicure','Spa manicure','Classic plus a warm soak and hand massage.','/images/client-hands.webp','salon',1200000,60,15,1 from public.categories where slug='manicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'french-tips','French tips','Crisp white tips on a sheer base.','/portfolio/p15.webp','salon',1000000,50,15,2 from public.categories where slug='manicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'nail-repair','Nail repair','Fix for a broken or lifted nail.','/images/tools-flatlay.webp','salon',200000,20,15,3 from public.categories where slug='manicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'gel-polish','Gel polish','Chip-resistant colour with a mirror shine.','/images/svc-gel.webp','salon',1200000,60,15,0 from public.categories where slug='gel';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'builder-gel','Builder gel','Strengthening gel for natural nails.','/images/polish-pour.webp','salon',1500000,75,15,1 from public.categories where slug='gel';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'gel-overlay','Gel overlay','A protective gel layer over your own nails.','/portfolio/p34.webp','salon',1400000,60,15,2 from public.categories where slug='gel';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'removal-and-refresh','Removal and refresh','Safe soak-off, then a fresh finish.','/portfolio/p11.webp','salon',500000,30,15,3 from public.categories where slug='gel';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'full-set','Full set','A sculpted set in your choice of shape and length.','/images/svc-acrylic.webp','salon',2500000,120,15,0 from public.categories where slug='acrylic';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'infill','Infill','Refresh the growth on an existing set.','/portfolio/p03.webp','salon',1500000,75,15,1 from public.categories where slug='acrylic';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'ombr-and-chrome','Ombré and chrome','Gradient or mirror finish added to a set.','/portfolio/p21.webp','salon',800000,30,15,2 from public.categories where slug='acrylic';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'soak-off-and-rebuild','Soak-off and rebuild','Remove the old set and start fresh.','/portfolio/p30.webp','salon',3000000,150,15,3 from public.categories where slug='acrylic';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'gold-line-work','Gold line work','Fine metallic lines, hand-drawn.','/portfolio/p04.webp','salon',400000,30,15,0 from public.categories where slug='nail-art';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'pressed-flowers','Pressed flowers','Real dried flowers sealed under gel.','/images/svc-nailart.webp','salon',600000,45,15,1 from public.categories where slug='nail-art';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'pearls-and-crystals','Pearls and crystals','Placed by hand, finished to last.','/portfolio/p17.webp','salon',500000,30,15,2 from public.categories where slug='nail-art';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'hand-painted-designs','Hand-painted designs','Bring a picture and we''ll paint it.','/portfolio/p09.webp','salon',800000,60,15,3 from public.categories where slug='nail-art';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'classic-pedicure','Classic pedicure','Soak, shape, polish.','/images/svc-pedicure.webp','salon',1000000,60,15,0 from public.categories where slug='pedicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'spa-pedicure','Spa pedicure','Scrub, mask and a long foot massage.','/portfolio/p26.webp','salon',1500000,80,15,1 from public.categories where slug='pedicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'gel-pedicure','Gel pedicure','Long-wear shine for sandal season.','/portfolio/p01.webp','salon',1400000,70,15,2 from public.categories where slug='pedicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'callus-care','Callus care','Smoothing for hard, dry heels.','/images/polish-row.webp','salon',500000,30,15,3 from public.categories where slug='pedicure';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'manicure-at-home','Manicure at home','Classic manicure in your space.','/images/svc-home.webp','home',1200000,60,15,0 from public.categories where slug='home';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'gel-at-home','Gel at home','Gel polish at your door.','/portfolio/p10.webp','home',1600000,75,15,1 from public.categories where slug='home';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'acrylic-at-home','Acrylic at home','Full set or infill at your place.','/portfolio/p33.webp','home',3000000,130,15,2 from public.categories where slug='home';
insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,'small-groups','Small groups','Two or more guests, one visit.','/portfolio/p27.webp','home',2000000,120,15,3 from public.categories where slug='home';
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Maitama',400000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Asokoro',400000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Wuse 2',300000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Garki',300000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Jabi',350000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Utako',350000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Gwarinpa',500000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Katampe',450000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Life Camp',450000,false);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Kubwa',700000,true);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Lugbe',800000,true);
insert into public.service_areas (name,transport_fee_kobo,needs_approval) values ('Karu / Nyanya',800000,true);

-- Mon to Sat 9am to 6pm; Sunday closed (0 = Sunday)
insert into public.working_hours (weekday,is_open,open,close) values (0,false,'09:00','18:00');
insert into public.working_hours (weekday,is_open,open,close) values (1,true,'09:00','18:00');
insert into public.working_hours (weekday,is_open,open,close) values (2,true,'09:00','18:00');
insert into public.working_hours (weekday,is_open,open,close) values (3,true,'09:00','18:00');
insert into public.working_hours (weekday,is_open,open,close) values (4,true,'09:00','18:00');
insert into public.working_hours (weekday,is_open,open,close) values (5,true,'09:00','18:00');
insert into public.working_hours (weekday,is_open,open,close) values (6,true,'09:00','18:00');
insert into public.business_settings (id) values (1) on conflict do nothing;
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p01.webp',1050,1400,array['Pedicure'],false,0);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p02.webp',1050,1400,array['Chrome'],true,1);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p03.webp',1071,1400,array['French'],false,2);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p04.webp',1152,1366,array['French'],true,3);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p05.webp',789,1400,array['Nail art'],false,4);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p06.webp',1050,1400,array['Nail art','French'],false,5);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p07.webp',790,1400,array['Nail art'],false,6);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p08.webp',1050,1400,array['Nail art'],false,7);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p09.webp',790,1400,array['Nail art'],true,8);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p10.webp',790,1400,array['Chrome'],false,9);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p11.webp',790,1400,array['Chrome'],false,10);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p12.webp',790,1400,array['Nail art'],false,11);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p13.webp',789,1400,array['Nail art','French'],false,12);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p14.webp',789,1400,array['French'],false,13);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p15.webp',790,1400,array['French'],true,14);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p16.webp',790,1400,array['Chrome'],true,15);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p17.webp',790,1400,array['Nail art','French'],false,16);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p18.webp',1050,1400,array['French'],false,17);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p19.webp',790,1400,array['Chrome'],false,18);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p20.webp',790,1400,array['French'],false,19);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p21.webp',789,1400,array['Chrome'],true,20);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p22.webp',789,1400,array['Chrome'],false,21);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p23.webp',789,1400,array['Nail art'],false,22);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p24.webp',1050,1400,array['Nail art'],false,23);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p25.webp',790,1400,array['French'],false,24);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p26.webp',789,1400,array['Pedicure'],false,25);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p27.webp',790,1400,array['Nail art'],false,26);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p28.webp',789,1400,array['French'],false,27);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p29.webp',789,1400,array['Nail art'],false,28);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p30.webp',1050,1400,array['Chrome'],true,29);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p31.webp',790,1400,array['Chrome'],false,30);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p32.webp',790,1400,array['Nail art'],false,31);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p33.webp',1050,1400,array['Nail art'],true,32);
insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values ('/portfolio/p34.webp',789,1400,array['Chrome'],false,33);
insert into public.site_content (id,whatsapp,phone,address,hours_text,instagram,facebook,owner_name,owner_title,owner_bio,owner_story,owner_photo_url) values (1,$q$+234 810 252 0404$q$,$q$+234 810 252 0404$q$,$q$DBB Plaza, 1st Avenue, Gwarinpa, Abuja$q$,$q$Mon – Sat · 9am – 6pm$q$,$q$https://www.instagram.com/prettyfingers_rm/$q$,$q$https://web.facebook.com/people/Pretty-Fingers/61558964632348/$q$,$q$Rosemary$q$,$q$Founder and lead nail technician$q$,$q$I'm Rosemary, a nail technician with over four years of experience and 200+ clients served.$q$,$q$I've always been a creative at heart, drawn to making things, fixing things, exploring ideas and finding beauty in the details. My journey into nail artistry began shortly after my NYSC programme, when I travelled to Ondo State to learn the craft. What started as an interest has grown into a passion that I've consistently nurtured over the years, and I'm proud of how far I've come and how much I've grown.

With a background in History Education, I believe patience is one of the most valuable qualities I bring into my work. Teaching has taught me the importance of taking things one step at a time, understanding individual needs and never rushing the learning process. I carry that same patience into my nail artistry and when training my students.

I am particularly passionate about the craft behind beautiful nails. From proper preparation to extension application, shaping, design and the smallest finishing details, I believe every step matters. I take my time, pay attention to the details and constantly challenge myself to improve and surpass my own expectations.

Above all, my greatest satisfaction comes from seeing women leave my chair happy, confident and excited about their nails. Knowing that I've played a part in making someone feel good about herself is what makes this journey so rewarding.

Today, I'm based in Abuja, where I continue to grow, create and share my passion through Pretty Fingers.

For me, it's never just about the finished set. It's about the care, patience and artistry behind every detail.$q$,$q$/images/rosemary.webp$q$) on conflict do nothing;
