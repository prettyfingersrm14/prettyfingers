export const LIVE_SITE_URL = "https://prettyfingers.ng";

function normalizeConfiguredUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.hostname.endsWith(".vercel.app")) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** Canonical public URL. Production always uses the live domain; development uses localhost or the current request host. */
export function publicSiteUrl(req?: Request) {
  if (process.env.NODE_ENV !== "production") {
    if (req) return new URL(req.url).origin;
    return normalizeConfiguredUrl(process.env.NEXT_PUBLIC_SITE_URL) ?? "http://localhost:3000";
  }
  return normalizeConfiguredUrl(process.env.NEXT_PUBLIC_SITE_URL) ?? LIVE_SITE_URL;
}

export function siteUrl(req?: Request) {
  return publicSiteUrl(req);
}
