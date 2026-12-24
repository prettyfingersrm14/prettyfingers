import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/booking-server";
import { changePlan } from "@/lib/late-change";
import { notifyBooking, notifyOwner } from "@/lib/notify";
import { money } from "@/lib/admin";
import { fmtWhen } from "@/lib/time";

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { reference, acceptFee, reason, note } = await req.json().catch(() => ({}));
  if (typeof reason !== "string" || reason.trim().length < 2) return NextResponse.json({ error: "Please tell us why you need to cancel." }, { status: 400 });
  const db = createAdmin();
  const { data: b } = await db.from("bookings").select("*, payments(kind,amount_kobo,status)").eq("reference", reference).eq("user_id", user.id).maybeSingle();
  if (!b || !["pending", "awaiting_approval", "confirmed"].includes(b.status)) return NextResponse.json({ error: "This booking can't be cancelled." }, { status: 400 });
  if (new Date(b.starts_at).getTime() <= Date.now()) return NextResponse.json({ error: "This appointment has already started. Please contact us." }, { status: 400 });
  const s = await getSettings(db), plan = changePlan(b, s, "cancel");
  if (plan.needsConfirm && !acceptFee) return NextResponse.json({ needsFee: true, message: plan.message }, { status: 409 });
  const charged = plan.forfeit + plan.fee;
  await db.from("bookings").update({ status: "cancelled", late_fee_kobo: b.late_fee_kobo + charged }).eq("id", b.id);
  await db.from("booking_events").insert({ booking_id: b.id, kind: "cancel", reason: reason.slice(0, 80), details: typeof note === "string" ? note.slice(0, 500) : null, old_starts_at: b.starts_at, fee_kobo: charged || null });
  await notifyBooking(db, b.id, "cancelled", { owner: false });
  await notifyOwner("Appointment cancelled", `${b.title} on ${fmtWhen(b.starts_at)} was cancelled by the customer. Reason: ${reason}${typeof note === "string" && note ? ` (${note.slice(0, 200)})` : ""}.${charged ? ` Kept under the policy: ${money(charged)}.` : ""}`, { reference: b.reference, adminUrl: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/bookings/${b.reference}` });
  return NextResponse.json({ ok: true });
}
