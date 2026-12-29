import type { MetadataRoute } from "next";
import { publicSiteUrl } from "@/lib/site-url";
export default function robots(): MetadataRoute.Robots {
  const base = publicSiteUrl();
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/account", "/api", "/dev", "/forgot", "/login", "/reset", "/signup"],
    },
    sitemap: `${base.replace(/\/+$/, "")}/sitemap.xml`,
    host: base.replace(/\/+$/, ""),
  };
}
