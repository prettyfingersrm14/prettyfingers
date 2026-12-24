import { services as fallback, slugify, type Service, type SubService, type MoodId } from "./content";
import { publicClient } from "./supabase/public";
import type { PayOption } from "./pricing";
import type { SupabaseClient } from "@supabase/supabase-js";

export type { PayOption };
export interface Sub extends SubService { id: string; slug: string; kind: "salon" | "home"; buffer: number; payOptions: PayOption[]; depositPercent: number }
export interface Category extends Omit<Service, "subs"> { subs: Sub[] }

const fromStatic = (s: Service): Category => ({
  ...s,
  subs: s.subs.map((t) => ({ ...t, id: `static:${s.slug}:${slugify(t.name)}`, slug: slugify(t.name), kind: s.id === "home" ? "home" : "salon", buffer: 15, payOptions: ["full", "deposit", "at_salon"], depositPercent: 30 })),
});

/** Reads the catalogue from Supabase (editable in the admin dashboard); falls back to lib/content.ts when it isn't set up. */
export async function getCatalog(client?: SupabaseClient, report?: (msg: string) => void): Promise<Category[]> {
  if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    try {
      const { data, error } = await (client ?? publicClient()).from("categories").select("*, sub_services(*)").eq("active", true).order("sort_order");
      if (error) report?.(error.message);
      else if (!data?.length) report?.("The categories table is empty or not readable.");
      if (!error && data?.length) {
        return data.map((c): Category => ({
          id: (c.mood ?? "petal") as MoodId, slug: c.slug, name: c.name, tagline: c.tagline ?? "", body: c.body ?? "", image: c.image_url ?? "/images/svc-manicure.webp",
          alt: `${c.name} nails`, bestFor: c.best_for ?? "",
          subs: (c.sub_services ?? []).filter((t: { active: boolean }) => t.active).sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
            .map((t: Record<string, any>): Sub => ({
              id: t.id, slug: t.slug, kind: t.kind, name: t.name, desc: t.description ?? "", price: Math.round(t.price_kobo / 100), mins: t.duration_min,
              image: t.image_url ?? c.image_url ?? "/images/svc-manicure.webp", buffer: t.buffer_min, payOptions: t.payment_options, depositPercent: t.deposit_percent,
            })),
        }));
      }
    } catch (e) { report?.(e instanceof Error ? e.message : "Unexpected error"); }
  }
  return fallback.map(fromStatic);
}
