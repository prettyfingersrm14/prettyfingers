// Usage: npx tsx scripts/gen-seed.ts > supabase/seed.sql
import { services } from "../lib/content";
import { works } from "../lib/portfolio";
import { SITE_DEFAULTS } from "../lib/owner-default";
const q = (s: string) => "'" + s.replace(/'/g, "''") + "'";
const out: string[] = ["-- Starter content. Everything here is placeholder and editable later.", ""];
services.forEach((c, i) => {
  out.push(`insert into public.categories (slug,name,tagline,body,best_for,image_url,mood,sort_order) values (${q(c.slug)},${q(c.name)},${q(c.tagline)},${q(c.body)},${q(c.bestFor)},${q(c.image)},${q(c.id)},${i});`);
});
services.forEach((c) => c.subs.forEach((t, j) => {
  const slug = t.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  out.push(`insert into public.sub_services (category_id,slug,name,description,image_url,kind,price_kobo,duration_min,buffer_min,sort_order) select id,${q(slug)},${q(t.name)},${q(t.desc)},${q(t.image)},${q(c.id === "home" ? "home" : "salon")},${t.price * 100},${t.mins},15,${j} from public.categories where slug=${q(c.slug)};`);
}));
const areas: [string, number, boolean][] = [["Maitama", 4000, false], ["Asokoro", 4000, false], ["Wuse 2", 3000, false], ["Garki", 3000, false], ["Jabi", 3500, false], ["Utako", 3500, false], ["Gwarinpa", 5000, false], ["Katampe", 4500, false], ["Life Camp", 4500, false], ["Kubwa", 7000, true], ["Lugbe", 8000, true], ["Karu / Nyanya", 8000, true]];
areas.forEach(([n, f, a]) => out.push(`insert into public.service_areas (name,transport_fee_kobo,needs_approval) values (${q(n)},${f * 100},${a});`));
out.push("", "-- Mon to Sat 9am to 6pm; Sunday closed (0 = Sunday)");
for (let d = 0; d < 7; d++) out.push(`insert into public.working_hours (weekday,is_open,open,close) values (${d},${d !== 0},'09:00','18:00');`);
out.push("insert into public.business_settings (id) values (1) on conflict do nothing;");
works.forEach((w, i) => out.push(`insert into public.gallery_items (image_url,width,height,tags,featured,sort_order) values (${q(w.src)},${w.w},${w.h},array[${w.tags.map(q).join(",")}],${!!w.featured},${i});`));
const keys = Object.keys(SITE_DEFAULTS) as (keyof typeof SITE_DEFAULTS)[];
out.push(`insert into public.site_content (id,${keys.join(",")}) values (1,${keys.map((k) => "$q$" + SITE_DEFAULTS[k] + "$q$").join(",")}) on conflict do nothing;`);
console.log(out.join("\n"));
