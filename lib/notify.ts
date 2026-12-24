import type { SupabaseClient } from "@supabase/supabase-js";
import { sendTemplate, OWNER_EMAIL } from "./mail";
import type { EmailKind, EmailData } from "./email-templates";
import { fmtWhen } from "./time";
import { getSettings } from "./booking-server";
import { paidOf, refundedOf, money } from "./admin";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Builds the template data for a booking (customer details, money, links). */
export async function bookingData(db: SupabaseClient, bookingId: string) {
  const { data: b } = await db.from("bookings").select("*, sub_services(name,slug,categories(slug)), booking_items(name,quantity), profiles(full_name,phone,email), payments(kind,amount_kobo,status)").eq("id", bookingId).maybeSingle();
  if (!b) return null;
  const s = await getSettings(db);
  const net = paidOf(b.payments) - refundedOf(b.payments);
  const d: EmailData = {
    name: b.profiles?.full_name, customer: b.profiles?.full_name, phone: b.profiles?.phone ?? b.phone, email: b.profiles?.email, reference: b.reference, service: b.title ?? b.sub_services?.name,
    when: fmtWhen(b.starts_at), where: b.kind === "home" ? b.address : "At the studio", total: money(b.total_kobo), paid: net > 0 ? money(net) : "", balance: b.total_kobo + b.late_fee_kobo - net > 0 ? money(b.total_kobo + b.late_fee_kobo - net) : "", lateFee: b.late_fee_kobo > 0 ? money(b.late_fee_kobo) : "", people: b.party_size > 1 ? `${b.party_size} people` : "",
    grace: s.grace_minutes, windowHours: s.change_window_hours, accountUrl: `${SITE()}/account`, adminUrl: `${SITE()}/admin/bookings/${b.reference}`,
    calendarUrl: `${SITE()}/api/calendar/${b.reference}`, resumeUrl: `${SITE()}/book?service=${b.sub_services?.categories?.slug ?? ""}&sub=${b.sub_services?.slug ?? ""}`,
  };
  return { b, d };
}

/** Email the customer (and, optionally, the owner) about a booking. Best-effort: never throws. */
export async function notifyBooking(db: SupabaseClient, bookingId: string, kind?: EmailKind, o: { owner?: boolean; extra?: Partial<EmailData> } = {}) {
  try {
    const x = await bookingData(db, bookingId);
    if (!x) return;
    const k: EmailKind = kind ?? (x.b.status === "awaiting_approval" ? "requested" : "confirmed");
    const d = { ...x.d, ...o.extra };
    if (x.d.email) await sendTemplate(x.d.email, k, d);
    if (o.owner ?? (k === "confirmed" || k === "requested")) await sendTemplate(OWNER_EMAIL, "owner_booking", d);
  } catch (e) { console.error("notify failed", e); }
}

export async function notifyOwner(heading: string, intro: string, d: EmailData = {}) {
  await sendTemplate(OWNER_EMAIL, "owner_note", { ...d, heading, intro });
}
