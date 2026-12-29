import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { settlePayment } from "@/lib/paystack";
import { fmtWhen } from "@/lib/time";
import { getSettings } from "@/lib/booking-server";
import { money } from "@/lib/admin";
import BookingAnalytics from "@/components/BookingAnalytics";

export const metadata = { title: "Booking" };
export const dynamic = "force-dynamic";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Done({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const sp = await searchParams;
  const ref = sp.reference ?? sp.trxref;
  if (!ref) redirect("/account");
  const db = createAdmin();
  const sel = "*, bookings(*)";
  let { data: pay } = await db.from("payments").select(sel).eq("paystack_reference", ref).maybeSingle() as { data: any };
  if (pay && pay.status === "initiated") { await settlePayment(db, ref); pay = (await db.from("payments").select(sel).eq("paystack_reference", ref).maybeSingle()).data; }
  const { data: b } = pay ? { data: pay.bookings } : await db.from("bookings").select("*").eq("reference", ref).maybeSingle();
  if (!b) redirect("/account");
  const user = await getUser();
  const settings = await getSettings(db);
  const balance = pay?.kind === "balance";
  const state = balance ? (pay.status === "success" ? "paid" : "fail") : b.status === "confirmed" ? "ok" : b.status === "awaiting_approval" ? "wait" : b.status === "pending" ? "pending" : "fail";
  const copy: Record<string, [string, string]> = {
    ok: ["You're booked.", "A confirmation is on its way to your inbox."],
    paid: ["Payment received.", `Thank you. ${money(pay?.amount_kobo ?? 0)} has been added to your booking and a receipt is on its way.`],
    wait: ["Request received.", "We'll approve your visit shortly and email you the next steps."],
    pending: ["Waiting for your payment.", `If you've just paid, give it a moment and refresh. Unpaid slots are held for about ${settings.hold_minutes} minutes.`],
    fail: ["That didn't go through.", balance ? "The payment wasn't completed. You can use the link again, or contact us." : "Your payment wasn't completed and the slot has been released. You're welcome to try again."],
  };
  const [h, p] = copy[state];
  const analyticsValue = pay?.status === "success" && typeof pay?.amount_kobo === "number"
    ? pay.amount_kobo / 100
    : Number(b.total_kobo ?? 0) / 100;
  return (
    <section className="auth"><div className="wrap narrow">
      <BookingAnalytics state={state} reference={b.reference} value={analyticsValue} />
      <p className="kicker">{b.reference}</p><h1 className="pf-title">{h}</h1><p className="lede">{p}</p>
      <div className="ct-card" style={{ marginTop: "1.6rem" }}><p><b>{b.title}</b></p><p className="muted">{fmtWhen(b.starts_at)}{b.kind === "home" ? ` · ${b.address}` : " · at the studio"}</p></div>
      <div className="row">
        {user && <Link href="/account/appointments" className="btn btn-dark">View my appointments</Link>}
        {["ok", "wait"].includes(state) && <a href={`/api/calendar/${b.reference}`} className="btn btn-ghost">Add to calendar</a>}
        {state === "fail" && !balance && <Link href="/book" className="btn btn-ghost">Try again</Link>}
      </div>
    </div></section>
  );
}
