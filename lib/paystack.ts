import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyBooking, notifyOwner, bookingData } from "./notify";
import { sendTemplate } from "./mail";
import { money } from "./admin";

const BASE = "https://api.paystack.co";
const secret = () => process.env.PAYSTACK_SECRET_KEY;
const headers = () => ({ Authorization: `Bearer ${secret()}`, "Content-Type": "application/json" });

export async function initPaystack(o: { email: string; amountKobo: number; reference: string; callback: string }) {
  if (!secret()) throw new Error("Online payment isn't switched on yet. Please choose 'pay at the appointment' or contact us.");
  const r = await fetch(`${BASE}/transaction/initialize`, { method: "POST", headers: headers(), body: JSON.stringify({ email: o.email, amount: o.amountKobo, reference: o.reference, callback_url: o.callback, currency: "NGN" }) });
  const j = await r.json();
  if (!j.status) throw new Error(j.message ?? "Could not start payment.");
  return j.data.authorization_url as string;
}

/** Always confirms with Paystack server-side; never trusts the browser or the webhook body alone. */
export async function settlePayment(db: SupabaseClient, reference: string): Promise<"success" | "pending" | "failed"> {
  const { data: pay } = await db.from("payments").select("*, bookings(id,status,reference)").eq("paystack_reference", reference).maybeSingle();
  if (!pay) return "failed";
  if (pay.status === "success") return "success";
  const r = await fetch(`${BASE}/transaction/verify/${encodeURIComponent(reference)}`, { headers: headers() });
  const d = (await r.json()).data;
  if (d?.status === "success" && d.amount === pay.amount_kobo) {
    await db.from("payments").update({ status: "success" }).eq("id", pay.id);
    if (pay.bookings?.status === "pending") { await db.from("bookings").update({ status: "confirmed" }).eq("id", pay.booking_id); await notifyBooking(db, pay.booking_id); }
    else if (pay.bookings?.status === "expired") {
      // Paid after the unpaid hold lapsed: take the slot back if it's still free, otherwise tell the owner.
      const { error } = await db.from("bookings").update({ status: "confirmed" }).eq("id", pay.booking_id);
      if (error) await notifyOwner("Paid after the slot was released", `Booking ${pay.bookings.reference} was paid for after its hold expired and the time has since been taken. Please rebook the customer or refund them.`, { adminUrl: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/bookings/${pay.bookings.reference}` });
      else await notifyBooking(db, pay.booking_id);
    }
    else { const x = await bookingData(db, pay.booking_id); if (x?.d.email) await sendTemplate(x.d.email, "receipt", { ...x.d, amount: money(pay.amount_kobo) }); }
    return "success";
  }
  if (d?.status === "failed" || d?.status === "abandoned") { await db.from("payments").update({ status: d.status }).eq("id", pay.id); return "failed"; }
  return "pending";
}

/** Starts a refund against a successful Paystack transaction. Throws with Paystack's message on failure. */
export async function refundPaystack(transactionReference: string, amountKobo: number) {
  if (!secret()) throw new Error("Paystack isn't configured. Record a manual refund instead.");
  const r = await fetch(`${BASE}/refund`, { method: "POST", headers: headers(), body: JSON.stringify({ transaction: transactionReference, amount: amountKobo }) });
  const j = await r.json();
  if (!j.status) throw new Error(j.message ?? "Paystack could not process the refund.");
}
