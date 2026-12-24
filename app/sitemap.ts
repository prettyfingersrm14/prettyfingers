import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const pages = ["", "/services", "/portfolio", "/about", "/contact", "/policy", "/privacy", "/terms"].map((p) => ({ url: base + p, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 }));
  const cats = (await getCatalog()).map((c) => ({ url: `${base}/services/${c.slug}`, changeFrequency: "weekly" as const, priority: 0.8 }));
  return [...pages, ...cats];
}
