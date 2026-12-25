import BookingFlow from "@/components/BookingFlow";
import { getCatalog } from "@/lib/catalog";
import { createClient, hasSupabase } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { ensureProfile } from "@/lib/profile";
import { getSettings } from "@/lib/booking-server";

export const metadata = {
  title: "Reserve your time",
  description: "Book manicure, gel, acrylic, nail art, pedicure and home-visit appointments with Pretty Fingers in Abuja.",
  keywords: [
    "book nails Abuja", "nail appointment Abuja", "online nail booking Abuja",
    "book manicure Abuja", "book gel nails Abuja", "book acrylic nails Abuja",
    "book nail art Abuja", "book pedicure Abuja", "nail booking Gwarinpa",
  ],
  alternates: { canonical: "/book" },
};
export const dynamic = "force-dynamic";

function Notice({ children }: { children: React.ReactNode }) {
  return <section className="auth"><div className="wrap narrow"><h1 className="pf-title">Booking opens soon.</h1><p className="lede">{children}</p></div></section>;
}

/** Open to everyone: visitors can choose treatments and a time first, and sign in only at the end. */
export default async function Book({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!hasSupabase()) return <Notice>Connect Supabase (see the README) to switch on online booking.</Notice>;
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();

  let why = "";
  const catalog = await getCatalog(createAdmin(), (m) => { why = m; });
  if (catalog.some((c) => c.subs.some((s) => s.id.startsWith("static:")))) return <Notice>The catalogue couldn't be read from the database{why ? ` (${why})` : ""}. Check that supabase/seed.sql ran without errors and that SUPABASE_SERVICE_ROLE_KEY is set in .env.local, then restart the dev server.</Notice>;

  const profile = user ? await ensureProfile(user) : null;
  const [areas, hours, settings] = await Promise.all([
    sb.from("service_areas").select("*").eq("active", true).order("name"),
    sb.from("working_hours").select("weekday,is_open"),
    getSettings(sb),
  ]);
  const service = sp.service ?? (sp.type === "home" ? "home" : undefined);
  return (
    <BookingFlow
      catalog={catalog} areas={areas.data ?? []} signedIn={!!user} resume={sp.resume === "1"}
      initial={{ service, sub: sp.sub }} profile={{ name: profile?.full_name ?? "", phone: profile?.phone ?? "" }}
      settings={{ ...settings, openWeekdays: (hours.data ?? []).filter((h) => h.is_open).map((h) => h.weekday) }}
    />
  );
}
