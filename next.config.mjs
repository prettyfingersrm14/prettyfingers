/** @type {import("next").NextConfig} */
export default {
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  images: { remotePatterns: [{ protocol: "https", hostname: "**.supabase.co" }] },
};
