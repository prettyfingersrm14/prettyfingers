import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").origin;
  const url = (path: string) => new URL(path, `${base}/`).toString();
  const pages: MetadataRoute.Sitemap = [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/services"), changeFrequency: "weekly", priority: 0.9 },
    { url: url("/book"), changeFrequency: "weekly", priority: 0.9 },
    { url: url("/portfolio"), changeFrequency: "weekly", priority: 0.8 },
    { url: url("/about"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/contact"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/policy"), changeFrequency: "monthly", priority: 0.5 },
    { url: url("/privacy"), changeFrequency: "monthly", priority: 0.3 },
    { url: url("/terms"), changeFrequency: "monthly", priority: 0.3 },
  ];
  const cats: MetadataRoute.Sitemap = (await getCatalog()).map((c) => ({
    url: url(`/services/${c.slug}`),
    changeFrequency: "weekly",
    priority: 0.8,
  }));
  return [...pages, ...cats];
}
