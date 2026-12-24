/** Where links and Paystack redirects should point. In development this is always the address you're browsing,
 *  so a production NEXT_PUBLIC_SITE_URL left in .env.local can't send you to the live domain. */
export function siteUrl(req?: Request) {
  if (process.env.NODE_ENV !== "production" && req) return new URL(req.url).origin;
  return process.env.NEXT_PUBLIC_SITE_URL ?? (req ? new URL(req.url).origin : "http://localhost:3000");
}
