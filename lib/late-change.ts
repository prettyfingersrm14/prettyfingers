import { paidOf, refundedOf } from "./admin";
import type { Settings } from "./booking-server";

/* eslint-disable @typescript-eslint/no-explicit-any */
const naira = (k: number) => "₦" + Math.round(k / 100).toLocaleString("en-NG");

/** What happens, in money, if a customer cancels or moves a confirmed booking right now. Driven by the editable policy settings. */
export function changePlan(b: any, s: Settings, kind: "cancel" | "reschedule") {
  const late = new Date(b.starts_at).getTime() - Date.now() < s.change_window_hours * 3600_000;
  const paid = Math.max(0, paidOf(b.payments) - refundedOf(b.payments));
  const live = b.status === "confirmed";
  let forfeit = 0, fee = 0, newDeposit = 0;
  if (live && kind === "cancel") {
    if (s.late_change_rule === "percent_fee") { if (late) fee = Math.round((b.service_kobo * s.late_change_fee_percent) / 100); if (s.deposit_non_refundable) forfeit = paid; }
    else if (s.deposit_non_refundable || late) forfeit = paid;
  }
  if (live && kind === "reschedule" && late) {
    if (s.late_change_rule === "percent_fee") fee = Math.round((b.service_kobo * s.late_change_fee_percent) / 100);
    else { forfeit = paid; newDeposit = b.payment_option === "deposit" && b.pay_now_kobo ? b.pay_now_kobo : Math.round((b.total_kobo * s.default_deposit_percent) / 100); }
  }
  const parts: string[] = [];
  if (kind === "cancel") {
    if (forfeit) parts.push(`Your deposit of ${naira(forfeit)} is non-refundable and will be kept.`);
    if (fee) parts.push(`A late-cancellation fee of ${naira(fee)} applies.`);
  } else {
    if (forfeit) parts.push(`Because this is within ${s.change_window_hours} hours of your appointment, your deposit of ${naira(forfeit)} is forfeited.`);
    if (newDeposit) parts.push(`A new deposit of ${naira(newDeposit)} is needed to secure your new time.`);
    if (fee) parts.push(`A late-change fee of ${naira(fee)} applies.`);
  }
  return { late, forfeit, fee, newDeposit, needsConfirm: forfeit > 0 || fee > 0 || newDeposit > 0, message: parts.join(" ") };
}
