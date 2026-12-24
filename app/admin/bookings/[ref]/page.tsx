import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin, money, paidOf, refundedOf } from "@/lib/admin";
import { fmtWhen, ymd, hm } from "@/lib/time";
import { bookingAction, rescheduleAction, recordPayment, refundAction, reconcileAction, addCharge } from "../../actions";
import { Badge, Card, OpBtn, Page } from "@/components/admin/ui";
import BalanceLink from "@/components/admin/BalanceLink";
import { getSettings } from "@/lib/booking-server";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function BookingDetail({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params, { db } = await requireAdmin();
  const { data: b } = await db.from("bookings").select("*, sub_services(name,categories(name)), booking_items(name,quantity,unit_price_kobo,duration_min), profiles(full_name,phone,email), service_areas(name), payments(*), booking_events(*)").eq("reference", ref).maybeSingle();
  if (!b) notFound();
  const settings = await getSettings(db);
  const paid = paidOf(b.payments), refunded = refundedOf(b.payments), due = b.total_kobo + b.late_fee_kobo - paid + refunded;
  const wa = String(b.profiles?.phone ?? b.guest_phone ?? b.phone ?? "").replace(/\D/g, "");
  const live = ["pending", "awaiting_approval", "confirmed"].includes(b.status);
  return (
    <Page title={b.title ?? b.sub_services?.name}>
      <p className="muted"><Link href="/admin/bookings" className="text-link">← Bookings</Link> · {b.reference} · <Badge s={b.status} /></p>
      <div className="agrid">
        <Card title="Appointment">
          <dl className="adl"><dt>When</dt><dd>{fmtWhen(b.starts_at)}</dd><dt>Type</dt><dd>{b.kind === "home" ? `Home visit · ${b.service_areas?.name ?? ""}` : "At the studio"}</dd>{b.address && <><dt>Address</dt><dd>{b.address}</dd></>}<dt>Pay option</dt><dd>{b.payment_option}</dd>{b.party_size > 1 && <><dt>People</dt><dd>{b.party_size}</dd></>}</dl>
          <ul className="appt-items">{(b.booking_items ?? []).map((i: any, n: number) => <li key={n}>{i.name}{i.quantity > 1 ? ` × ${i.quantity} people` : ""} · {i.duration_min * i.quantity} min · {money(i.unit_price_kobo * i.quantity)}</li>)}</ul>
          {b.notes && <div className="refnote"><span>Notes and references from the customer</span><p>{b.notes}</p></div>}
          {(b.reference_photos ?? []).length > 0 && <div className="refphotos"><span>Reference photos</span><ul>{b.reference_photos.map((u: string, i: number) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt={`Reference ${i + 1}`} /></a></li>)}</ul></div>}
          <div className="row">
            {b.status === "awaiting_approval" && <><OpBtn action={bookingAction} id={b.id} op="approve" label="Approve" cls="btn-accent" /><form action={bookingAction} className="inline"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="op" value="decline" /><input name="reason" placeholder="Reason (optional)" aria-label="Reason" /><button className="btn btn-ghost btn-sm">Decline</button></form></>}
            {b.status === "confirmed" && <><OpBtn action={bookingAction} id={b.id} op="complete" label="Mark completed" cls="btn-accent" /><OpBtn action={bookingAction} id={b.id} op="noshow" label="Mark no-show" /></>}
            {live && <OpBtn action={bookingAction} id={b.id} op="cancel" label="Cancel appointment" />}
          </div>
        </Card>
        <Card title="Customer">
          <dl className="adl"><dt>Name</dt><dd>{b.profiles?.full_name ?? b.guest_name ?? "Walk-in"}{b.source === "offline" && " (offline record)"}</dd><dt>Phone</dt><dd><a href={`tel:${b.profiles?.phone ?? b.guest_phone ?? b.phone}`}>{b.profiles?.phone ?? b.guest_phone ?? b.phone ?? "–"}</a>{wa.length > 7 && <> · <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="text-link">WhatsApp</a></>}</dd><dt>Email</dt><dd>{b.profiles?.email ? <a href={`mailto:${b.profiles.email}`}>{b.profiles.email}</a> : "–"}</dd></dl>
        </Card>
        <Card title="Money">
          <dl className="adl"><dt>Service</dt><dd>{money(b.service_kobo)}</dd>{b.transport_kobo > 0 && <><dt>Travel</dt><dd>{money(b.transport_kobo)}</dd></>}{b.discount_kobo > 0 && <><dt>Promo</dt><dd>−{money(b.discount_kobo)}</dd></>}<dt>Total</dt><dd><b>{money(b.total_kobo)}</b></dd>{b.late_fee_kobo > 0 && <><dt>Fees (late / forfeited deposit)</dt><dd>{money(b.late_fee_kobo)}</dd></>}<dt>Paid</dt><dd>{money(paid)}{refunded > 0 && ` (refunded ${money(refunded)})`}</dd><dt>Balance due</dt><dd><b>{money(Math.max(0, due))}</b></dd></dl>
          {live || b.status === "completed" ? <form action={recordPayment} className="aform inline-form"><input type="hidden" name="id" value={b.id} /><label className="fld"><span>Record a payment (₦)</span><input name="amount" type="number" min="1" step="1" defaultValue={Math.max(0, Math.round(due / 100))} required /></label><label className="fld"><span>Received by</span><select name="method"><option value="cash">Cash</option><option value="transfer">Bank transfer</option><option value="pos">POS</option></select></label><button className="btn btn-dark btn-sm">Record</button></form> : null}
        </Card>
        {live && <Card title="Reschedule"><form action={rescheduleAction} className="aform inline-form"><input type="hidden" name="id" value={b.id} /><label className="fld"><span>New date</span><input type="date" name="date" defaultValue={ymd(new Date(b.starts_at))} required /></label><label className="fld"><span>Time</span><input type="time" name="time" defaultValue={hm(new Date(b.starts_at))} required /></label><button className="btn btn-dark btn-sm">Move</button></form><p className="muted">Overrides opening hours, but never double-books. The customer is emailed.</p></Card>}
      </div>
      {["confirmed", "completed"].includes(b.status) && b.source !== "offline" && <Card title="Add a charge from the policy">
        <div className="row" style={{ marginTop: 0 }}>
          <form action={addCharge}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="kind" value="late" /><button className="btn btn-ghost btn-sm">Add late-arrival fee ({money(settings.late_arrival_fee_kobo)})</button></form>
          <form action={addCharge} className="inline"><input type="hidden" name="id" value={b.id} /><input type="hidden" name="kind" value="design" /><input name="amount" type="number" min={Math.round(settings.design_change_min_kobo / 100)} max={Math.round(settings.design_change_max_kobo / 100)} defaultValue={Math.round(settings.design_change_min_kobo / 100)} aria-label="Design change fee (₦)" /><button className="btn btn-ghost btn-sm">Add design-change fee</button></form>
        </div><p className="muted">Adds to what the customer owes, then you can collect it below.</p></Card>}
      {["confirmed", "completed", "no_show"].includes(b.status) && b.source !== "offline" && <Card title="Collect the balance"><BalanceLink bookingId={b.id} dueNaira={Math.max(0, Math.round(due / 100))} hasEmail={!!b.profiles?.email} /></Card>}
      {(b.booking_events ?? []).length > 0 && <Card title="Changes by the customer"><ul className="alist">{[...b.booking_events].sort((a: any, c: any) => c.created_at.localeCompare(a.created_at)).map((e: any) => <li key={e.id} className="arow"><div><b>{e.kind === "cancel" ? "Cancelled" : "Rescheduled"}</b> · {e.reason}{e.details ? <> · <span className="muted">{e.details}</span></> : null}<p className="muted">{fmtWhen(e.created_at)}{e.kind === "reschedule" && e.new_starts_at ? ` · from ${fmtWhen(e.old_starts_at)} to ${fmtWhen(e.new_starts_at)}` : ""}{e.fee_kobo ? ` · late fee ${money(e.fee_kobo)}` : ""}</p></div></li>)}</ul></Card>}
      <Card title="Payments">
        {b.status === "cancelled" && b.late_fee_kobo > 0 && <p className="note">Late-cancellation fee {money(b.late_fee_kobo)}. Retain it from the deposit paid ({money(paid)}); refundable: <b>{money(Math.max(0, paid - refunded - b.late_fee_kobo))}</b>.</p>}
        <div className="tablewrap"><table className="atable"><thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Status</th><th>Method</th><th></th></tr></thead><tbody>
          {(b.payments ?? []).map((p: any) => <tr key={p.id}><td>{fmtWhen(p.created_at)}</td><td>{p.kind}</td><td>{p.kind === "refund" ? "−" : ""}{money(p.amount_kobo)}</td><td>{p.status}</td><td>{p.method}{p.paystack_reference ? ` · ${p.paystack_reference}` : ""}</td><td>
            {p.status === "initiated" && p.paystack_reference && <form action={reconcileAction}><input type="hidden" name="reference" value={p.paystack_reference} /><button className="btn btn-ghost btn-sm">Check with Paystack</button></form>}
            {p.status === "success" && p.kind !== "refund" && <form action={refundAction} className="inline"><input type="hidden" name="payment_id" value={p.id} /><input name="amount" type="number" min="1" defaultValue={Math.round(p.amount_kobo / 100)} aria-label="Refund amount (₦)" /><select name="mode" aria-label="Refund method"><option value="manual">Manual (already sent)</option>{p.method === "paystack" && <option value="paystack">Via Paystack</option>}</select><button className="btn btn-ghost btn-sm">Refund</button></form>}
          </td></tr>)}
          {!b.payments?.length && <tr><td colSpan={6} className="muted">No payments yet.</td></tr>}
        </tbody></table></div>
      </Card>
    </Page>
  );
}
