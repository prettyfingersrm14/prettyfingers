import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { slotsFor } from "@/lib/booking-server";
import { changePlan } from "@/lib/late-change";
import { toDate, fmtWhen } from "@/lib/time";
import { notifyBooking, notifyOwner } from "@/lib/notify";
import { initPaystack } from "@/lib/paystack";
import { siteUrl } from "@/lib/site-url";
import { money } from "@/lib/admin";

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { reference, date, time, acceptFee, reason, note } = await req.json().catch(() => ({}));
  if (typeof reason !== "string" || reason.trim().length < 2) return NextResponse.json({ error: "Please tell us why you need a different time." }, { status: 400 });
  const db = createAdmin();
  const { data: b } = await db.from("bookings").select("*, payments(kind,amount_kobo,status)").eq("reference", reference).eq("user_id", user.id).maybeSingle();
  if (!b || !["pending", "awaiting_approval", "confirmed"].includes(b.status)) return NextResponse.json({ error: "This booking can't be rescheduled." }, { status: 400 });
  if (new Date(b.starts_at).getTime() <= Date.now()) return NextResponse.json({ error: "This appointment has already started. Please contact us." }, { status: 400 });
  const span = Math.round((new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60_000);
  const { slots, settings } = await slotsFor(db, { duration_min: span, buffer_min: 0, kind: "salon" }, String(date), b.id);
  const plan = changePlan(b, settings, "reschedule");
  if (plan.needsConfirm && !acceptFee) return NextResponse.json({ needsFee: true, message: plan.message }, { status: 409 });
  if (!slots.includes(String(time))) return NextResponse.json({ error: "That time isn't available. Please choose another." }, { status: 409 });

  const starts = toDate(String(date), String(time)), ends = new Date(starts.getTime() + span * 60_000);
  const needsDeposit = plan.newDeposit > 0;
  const { error } = await db.from("bookings").update({ starts_at: starts.toISOString(), ends_at: ends.toISOString(), late_fee_kobo: b.late_fee_kobo + plan.forfeit + plan.fee, status: needsDeposit ? "pending" : b.status, hold_until: null, reminded_24h: false, reminded_2h: false }).eq("id", b.id);
  if (error) return NextResponse.json({ error: error.code === "23P01" ? "That time was just taken." : "Could not reschedule." }, { status: 409 });
  await db.from("booking_events").insert({ booking_id: b.id, kind: "reschedule", reason: reason.slice(0, 80), details: typeof note === "string" ? note.slice(0, 500) : null, old_starts_at: b.starts_at, new_starts_at: starts.toISOString(), fee_kobo: plan.forfeit + plan.fee || null });

  let payUrl: string | undefined;
  if (needsDeposit) {
    const ref = `${b.reference}-R${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    await db.from("payments").insert({ booking_id: b.id, paystack_reference: ref, kind: "deposit", amount_kobo: plan.newDeposit });
    try { payUrl = await initPaystack({ email: user.email!, amountKobo: plan.newDeposit, reference: ref, callback: `${siteUrl(req)}/book/done` }); }
    catch (e) { // put everything back if payment can't start
      await db.from("payments").delete().eq("paystack_reference", ref);
      await db.from("bookings").update({ starts_at: b.starts_at, ends_at: b.ends_at, late_fee_kobo: b.late_fee_kobo, status: b.status }).eq("id", b.id);
      return NextResponse.json({ error: e instanceof Error ? e.message : "Could not start the deposit payment." }, { status: 502 });
    }
  } else await notifyBooking(db, b.id, "rescheduled", { owner: false });
  await notifyOwner("Appointment rescheduled", `${b.title} moved from ${fmtWhen(b.starts_at)} to ${fmtWhen(starts)}. Reason: ${reason}${typeof note === "string" && note ? ` (${note.slice(0, 200)})` : ""}.${plan.forfeit ? ` Deposit forfeited: ${money(plan.forfeit)}.` : ""}${needsDeposit ? ` Waiting for a new deposit of ${money(plan.newDeposit)}.` : ""}`, { reference: b.reference, adminUrl: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/bookings/${b.reference}` });
  return NextResponse.json({ ok: true, payUrl });
}
