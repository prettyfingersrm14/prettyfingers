import { createClient } from "./supabase/server";
import { getSettings } from "./booking-server";

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function loadAccount() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const [{ data: bookings }, { data: hours }, settings] = await Promise.all([
    sb.from("bookings").select("*, sub_services(name,slug,categories(slug)), booking_items(name,quantity), payments(kind,amount_kobo,status)").order("starts_at", { ascending: false }),
    sb.from("working_hours").select("weekday,is_open"),
    getSettings(sb),
  ]);
  const now = Date.now();
  const all = (bookings ?? []) as any[];
  const upcoming = all.filter((b) => ["pending", "awaiting_approval", "confirmed"].includes(b.status) && new Date(b.ends_at).getTime() > now).reverse();
  const past = all.filter((b) => !upcoming.includes(b));
  return { user: user!, upcoming, past, settings, openWeekdays: (hours ?? []).filter((h: any) => h.is_open).map((h: any) => h.weekday) };
}
