"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { fmtWhen } from "@/lib/time";
import SlotPicker from "../SlotPicker";
import { Badge } from "../admin/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
const RESCHED = ["Something came up", "I need a different time", "Transport or travel issue", "I changed my plans", "Other"];
const CANCEL = ["Something came up", "I'm unwell", "Money is tight right now", "I found another option", "I changed my mind", "Other"];
const naira = (k: number) => "₦" + Math.round(k / 100).toLocaleString("en-NG");

export default function ApptCard({ b, windowHours, repairHours, openWeekdays, days }: { b: any; windowHours: number; repairHours: number; openWeekdays: number[]; days: number }) {
  const router = useRouter();
  const [open, setOpen] = useState<"" | "resched" | "cancel" | "repair">("");
  const [slot, setSlot] = useState({ date: "", time: "" });
  const [reason, setReason] = useState(""); const [note, setNote] = useState(""); const [still, setStill] = useState(false);
  const [confirm, setConfirm] = useState<{ message: string; kind: "cancel" | "reschedule" } | null>(null);
  const [msg, setMsg] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  const live = ["pending", "awaiting_approval", "confirmed"].includes(b.status);
  const paid = (b.payments ?? []).filter((p: any) => p.status === "success" && p.kind !== "refund").reduce((n: number, p: any) => n + p.amount_kobo, 0) - (b.payments ?? []).filter((p: any) => p.kind === "refund").reduce((n: number, p: any) => n + p.amount_kobo, 0);
  const owed = Math.max(0, b.total_kobo + b.late_fee_kobo - paid);
  const repairOk = b.status === "completed" && Date.now() - new Date(b.starts_at).getTime() < repairHours * 3600_000;
  const reset = () => { setOpen(""); setReason(""); setNote(""); setStill(false); setConfirm(null); setMsg(""); };

  async function act(kind: "cancel" | "reschedule", accept = false) {
    setBusy(true); setMsg("");
    const r = await fetch(`/api/bookings/${kind}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: b.reference, ...(kind === "reschedule" ? slot : {}), acceptFee: accept, reason, note }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.status === 409 && j.needsFee) { setConfirm({ message: j.message, kind }); return; }
    if (!r.ok) { setMsg(j.error ?? "Something went wrong."); return; }
    if (j.payUrl) { window.location.href = j.payUrl; return; }
    reset(); setOk(kind === "cancel" ? "Appointment cancelled." : "Appointment rescheduled."); router.refresh();
  }
  async function repair() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/bookings/repair", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reference: b.reference, note }) });
    const j = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { setMsg(j.error ?? "Something went wrong."); return; }
    reset(); setOk("Thank you. We'll be in touch shortly to arrange your repair.");
  }

  return (
    <article className="appt2">
      <div className="appt-top"><div><h3>{b.title ?? b.sub_services?.name}</h3><p className="muted">{b.kind === "home" ? "At your place" : "At the studio"}{b.party_size > 1 ? ` · ${b.party_size} people` : ""}</p></div><Badge s={b.status} /></div>
      <p className="appt-when">{fmtWhen(b.starts_at)}</p>
      {b.kind === "home" && <p className="muted">{b.address}</p>}
      {(b.booking_items?.length ?? 0) > 1 && <ul className="appt-items">{b.booking_items.map((i: any, n: number) => <li key={n}>{i.name}{i.quantity > 1 ? ` × ${i.quantity}` : ""}</li>)}</ul>}
      <p className="muted appt-pay">Total {naira(b.total_kobo)}{b.late_fee_kobo > 0 ? ` + ${naira(b.late_fee_kobo)} fees` : ""}{paid > 0 ? ` · paid ${naira(paid)}` : ""}{live && owed > 0 && b.status === "confirmed" ? ` · balance ${naira(owed)}` : ""} · Ref {b.reference}</p>
      {b.status === "pending" && <div className="row" style={{ marginTop: ".8rem" }}><Link href={`/pay/${(b.payments ?? []).find((p: any) => p.status === "initiated")?.paystack_reference ?? b.reference}`} className="btn btn-accent btn-sm">Complete payment</Link></div>}
      {live && b.status !== "pending" && (
        <div className="row" style={{ marginTop: ".9rem" }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const o = open === "resched"; reset(); if (!o) setOpen("resched"); }}>Reschedule</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { const o = open === "cancel"; reset(); if (!o) setOpen("cancel"); }}>Cancel</button>
        </div>
      )}
      {live && b.status === "confirmed" && new Date(b.starts_at).getTime() - Date.now() < windowHours * 3600_000 && <p className="muted note">This is within {windowHours} hours of your appointment, so our late-change policy applies. You'll see exactly what it means before anything is changed.</p>}
      {confirm && <div className="note feebox" role="alert"><p>{confirm.message} Continue?</p><div className="row" style={{ marginTop: ".5rem" }}><button type="button" className="btn btn-dark btn-sm" disabled={busy} onClick={() => act(confirm.kind, true)}>Yes, continue</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirm(null)}>No, keep it</button></div></div>}

      {open === "resched" && (
        <div className="resched"><p className="muted">Choose a new time. Your appointment takes the same length.</p>
          <label className="fld"><span>Why do you need a different time?</span><select value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose a reason</option>{RESCHED.map((r) => <option key={r}>{r}</option>)}</select></label>
          <label className="fld"><span>Anything else? <i>(optional)</i></span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></label>
          <SlotPicker query={`exclude=${b.reference}`} openWeekdays={openWeekdays} days={days} date={slot.date} time={slot.time} onChange={(d, t) => setSlot({ date: d, time: t })} />
          <div className="row"><button type="button" className="btn btn-dark btn-sm" disabled={!slot.time || !reason || busy} onClick={() => act("reschedule")}>Confirm new time</button></div>
        </div>
      )}
      {open === "cancel" && (
        <div className="resched">
          {!still ? (<>
            <h4 className="keep">Before you go…</h4>
            <p>Your time is reserved just for you, and we're looking forward to it. If it's the timing, <b>rescheduling is quick and free</b> until {windowHours} hours before, and your deposit stays with your booking.</p>
            <div className="row"><button type="button" className="btn btn-accent btn-sm" onClick={() => { reset(); setOpen("resched"); }}>Reschedule instead</button><button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Keep my appointment</button><button type="button" className="link" onClick={() => setStill(true)}>I still need to cancel</button></div>
          </>) : (<>
            <label className="fld"><span>Could you tell us why?</span><select value={reason} onChange={(e) => setReason(e.target.value)}><option value="">Choose a reason</option>{CANCEL.map((r) => <option key={r}>{r}</option>)}</select></label>
            <label className="fld"><span>Anything we could have done better? <i>(optional)</i></span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} /></label>
            <div className="row"><button type="button" className="btn btn-dark btn-sm" disabled={!reason || busy} onClick={() => act("cancel")}>Cancel appointment</button><button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Keep it</button></div>
          </>)}
        </div>
      )}
      {open === "repair" && (
        <div className="resched"><p className="muted">Service-related damage is repaired free within {repairHours} hours. Tell us what happened.</p>
          <label className="fld"><span>What needs fixing?</span><textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Which nail(s), and what happened?" /></label>
          <div className="row"><button type="button" className="btn btn-dark btn-sm" disabled={busy || note.trim().length < 3} onClick={repair}>Send request</button><button type="button" className="btn btn-ghost btn-sm" onClick={reset}>Close</button></div></div>
      )}
      {ok && <p className="note" role="status">{ok}</p>}
      {msg && <p className="cf-err" role="alert">{msg}</p>}
      {b.status === "completed" && <p className="muted" style={{ marginTop: ".6rem" }}>Loved it? <Link href="/account/reviews" className="text-link">Leave a review</Link>{b.sub_services?.slug && <> · <Link href={`/book?service=${b.sub_services.categories?.slug}&sub=${b.sub_services.slug}`} className="text-link">Book again</Link></>}{repairOk && <> · <button type="button" className="link" onClick={() => { reset(); setOpen("repair"); }}>Request a free repair</button></>}</p>}
    </article>
  );
}
