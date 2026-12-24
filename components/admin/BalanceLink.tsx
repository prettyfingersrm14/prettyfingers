"use client";
import { useState } from "react";

/** Generates a payment link for what's still owed. Copy it, or email it to the customer in the designed template. */
export default function BalanceLink({ bookingId, dueNaira, hasEmail }: { bookingId: string; dueNaira: number; hasEmail: boolean }) {
  const [amount, setAmount] = useState(String(dueNaira));
  const [url, setUrl] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function make(email: boolean) {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/payment-link", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingId, amount: Number(amount), email }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg(j.error ?? "Something went wrong."); return; }
    setUrl(j.url); setMsg(email ? `Emailed to the customer (${j.amount}).` : `Link ready for ${j.amount}.`);
  }
  async function copy() { await navigator.clipboard.writeText(url); setMsg("Link copied."); }
  if (dueNaira <= 0) return <p className="muted">Nothing is owed on this booking.</p>;
  return (
    <div className="balance">
      <p className="muted">The customer pays securely on the platform. The amount is fixed from what's left.</p>
      <div className="inline-form"><label className="fld"><span>Amount (₦)</span><input type="number" min="1" max={dueNaira} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <button type="button" className="btn btn-dark btn-sm" disabled={busy} onClick={() => make(false)}>Create link</button>
        <button type="button" className="btn btn-ghost btn-sm" disabled={busy || !hasEmail} onClick={() => make(true)}>Email it to the customer</button></div>
      {url && <div className="linkbox"><input readOnly value={url} aria-label="Payment link" onFocus={(e) => e.currentTarget.select()} /><button type="button" className="btn btn-ghost btn-sm" onClick={copy}>Copy</button></div>}
      {msg && <p className="note" role="status">{msg}</p>}
    </div>
  );
}
