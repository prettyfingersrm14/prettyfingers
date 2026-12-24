import { NextResponse } from "next/server";
import { createAdmin } from "@/lib/supabase/admin";

/* eslint-disable @typescript-eslint/no-explicit-any */
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** "Add to calendar" file for a booking. */
export async function GET(_req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const db = createAdmin();
  const { data: b } = await db.from("bookings").select("*, booking_items(duration_min,quantity)").eq("reference", reference).in("status", ["pending", "awaiting_approval", "confirmed", "completed"]).maybeSingle();
  if (!b) return new NextResponse("Not found", { status: 404 });
  const { data: site } = await db.from("site_content").select("address").eq("id", 1).maybeSingle();
  const mins = (b.booking_items ?? []).reduce((n: number, i: any) => n + i.duration_min * i.quantity, 0) || 60;
  const start = new Date(b.starts_at), end = new Date(start.getTime() + mins * 60_000);
  const where = b.kind === "home" ? b.address : site?.address || "Pretty Fingers studio";
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Pretty Fingers//Booking//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", `UID:${b.reference}@prettyfingers`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(`Pretty Fingers: ${b.title ?? "Appointment"}`)}`, `LOCATION:${esc(where ?? "")}`, `DESCRIPTION:${esc(`Reference ${b.reference}. Please arrive on time.`)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Appointment in 2 hours", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return new NextResponse(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="pretty-fingers-${b.reference}.ics"` } });
}
