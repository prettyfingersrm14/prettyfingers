import { NextResponse } from "next/server";
import { createAdmin } from "@/lib/supabase/admin";
import { notifyBooking, bookingData } from "@/lib/notify";
import { expireStale, getSettings } from "@/lib/booking-server";
import { processQueue } from "@/lib/mail-queue";
import { sendTemplate, OWNER_EMAIL } from "@/lib/mail";
import { lagosMonth } from "@/lib/offers";

export const runtime = "nodejs";

/** Call every ~15 minutes with header `Authorization: Bearer $CRON_SECRET` (see .github/workflows/reminders.yml). */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new NextResponse("Unauthorized", { status: 401 });
  const db = createAdmin();
  await expireStale(db, (await getSettings(db)).hold_minutes);
  const now = Date.now(), iso = (ms: number) => new Date(ms).toISOString();
  let sent = 0;

  // 2-hour reminders first, so a late booking doesn't also get a 24-hour one
  const { data: soon } = await db.from("bookings").select("id").eq("status", "confirmed").eq("reminded_2h", false).gt("starts_at", iso(now)).lte("starts_at", iso(now + 2 * 3600_000));
  for (const b of soon ?? []) {
    await db.from("bookings").update({ reminded_2h: true, reminded_24h: true }).eq("id", b.id);
    await notifyBooking(db, b.id, "reminder2", { owner: false });
    const x = await bookingData(db, b.id); if (x) await sendTemplate(OWNER_EMAIL, "owner_note", { ...x.d, heading: `In 2 hours: ${x.d.service}`, intro: `${x.d.customer} (${x.d.phone ?? "no phone"}) arrives at ${x.d.when}.` });
    sent++;
  }
  const { data: day } = await db.from("bookings").select("id").eq("status", "confirmed").eq("reminded_24h", false).gt("starts_at", iso(now + 2 * 3600_000)).lte("starts_at", iso(now + 24 * 3600_000));
  for (const b of day ?? []) {
    await db.from("bookings").update({ reminded_24h: true }).eq("id", b.id);
    await notifyBooking(db, b.id, "reminder24", { owner: false });
    sent++;
  }
  // birthday-month greeting (once a year per customer)
  const st = await getSettings(db), year = new Date().getFullYear();
  if (st.birthday_enabled) {
    const { data: bd } = await db.from("profiles").select("id,full_name,email").eq("birth_month", lagosMonth()).not("email", "is", null).or(`birthday_emailed_year.is.null,birthday_emailed_year.lt.${year}`).limit(25);
    for (const p of bd ?? []) { await db.from("profiles").update({ birthday_emailed_year: year }).eq("id", p.id); await sendTemplate(p.email, "birthday", { name: p.full_name, percent: `${st.birthday_percent}%` }); sent++; }
  }
  const q = await processQueue(db, 40, 8000); // continues any big mailing automatically, within the daily limit
  return NextResponse.json({ ok: true, reminders: sent, mailing: q });
}
