import { publicClient } from "./supabase/public";
import { works as staticWorks, type Work } from "./portfolio";
import { SITE_DEFAULTS } from "./owner-default";

const on = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export interface SiteContent {
  whatsapp: string; phone: string; email: string; address: string; hours_text: string; instagram: string; facebook: string; tiktok: string;
  owner_name: string; owner_title: string; owner_bio: string; owner_story: string; owner_photo_url: string;
}
export const DEFAULT_SITE: SiteContent = { tiktok: "", ...SITE_DEFAULTS };

export async function getSite(): Promise<SiteContent> {
  if (!on()) return DEFAULT_SITE;
  try {
    const { data } = await publicClient().from("site_content").select("*").eq("id", 1).maybeSingle();
    if (data) return Object.fromEntries(Object.entries({ ...DEFAULT_SITE, ...data }).map(([k, v]) => [k, v ?? (DEFAULT_SITE as unknown as Record<string, string>)[k] ?? ""])) as unknown as SiteContent;
  } catch { /* use defaults */ }
  return DEFAULT_SITE;
}

export interface Review { id: string; name: string; service: string; rating: number; text: string }
const SAMPLE: Review[] = [1, 2, 3].map((i) => ({ id: `s${i}`, name: "Client name", service: "Gel set", rating: 5, text: "Sample review. Approved client reviews will appear here once the database is connected." }));

export async function getReviews(): Promise<Review[]> {
  if (!on()) return SAMPLE;
  try {
    const { data } = await publicClient().from("reviews").select("id,author_name,service_name,rating,body").eq("approved", true).order("created_at", { ascending: false }).limit(60);
    return (data ?? []).map((r) => ({ id: r.id, name: r.author_name, service: r.service_name ?? "", rating: r.rating, text: r.body }));
  } catch { return []; }
}

export async function getGallery(): Promise<Work[]> {
  if (on()) {
    try {
      const { data } = await publicClient().from("gallery_items").select("*").eq("active", true).order("sort_order").order("created_at", { ascending: false });
      if (data?.length) return data.map((g, i) => ({ src: g.image_url, w: g.width, h: g.height, tags: g.tags ?? [], alt: g.caption || `Pretty Fingers ${(g.tags?.[0] ?? "nail").toLowerCase()} set, photo ${i + 1}`, featured: g.featured }));
    } catch { /* fall back */ }
  }
  return staticWorks;
}
