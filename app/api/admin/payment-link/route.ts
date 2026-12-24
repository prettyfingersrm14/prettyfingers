import { NextResponse } from "next/server";
import { requireAdmin, paidOf, refundedOf, money } from "@/lib/admin";
import { siteUrl } from "@/lib/site-url";
import { sendTemplate } from "@/lib/mail";
import { bookingData } from "@/lib/notify";

/** Creates (or reuses) a payment link for what a customer still owes, optionally emailing it. */
export async function POST(req: Request) {
  const { db } = await requireAdmin();
  const { bookingId, amount, email } = await req.json().catch(() => ({}));
  const { data: b } = await db.from("bookings").select("id,reference,status,total_kobo,late_fee_kobo,payments(*)").eq("id", bookingId).maybeSingle();
  if (!b || !["confirmed", "completed", "no_show"].includes(b.status)) return NextResponse.json({ error: "A payment link can be made for confirmed or completed bookings." }, { status: 400 });
  const due = b.total_kobo + b.late_fee_kobo - paidOf(b.payments) + refundedOf(b.payments);
  if (due <= 0) return NextResponse.json({ error: "Nothing is owed on this booking." }, { status: 400 });
  const kobo = Math.min(due, Math.round(Number(amount ?? due / 100) * 100));
  if (kobo < 100) return NextResponse.json({ error: "Enter an amount of at least ₦1." }, { status: 400 });

  let pay = (b.payments ?? []).find((p: any) => p.kind === "balance" && p.status === "initiated" && p.amount_kobo === kobo);
  if (!pay) {
    const ref = `${b.reference}-B${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const { data } = await db.from("payments").insert({ booking_id: b.id, paystack_reference: ref, kind: "balance", amount_kobo: kobo }).select("*").single();
    pay = data;
  }
  const url = `${siteUrl(req)}/pay/${pay.paystack_reference}`;
  if (email) {
    const x = await bookingData(db, b.id);
    if (!x?.d.email) return NextResponse.json({ error: "This customer has no email on file." }, { status: 400 });
    await sendTemplate(x.d.email, "balance", { ...x.d, amount: money(kobo), payUrl: url });
  }
  return NextResponse.json({ url, amount: money(kobo), emailed: !!email });
}
