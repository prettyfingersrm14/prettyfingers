"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Sub = { id: string; name: string; price: number; mins: number };
type Line = { sub: string; name: string; qty: number; price: number; mins: number };
type Cust = { id: string; full_name: string; email: string | null; phone: string | null };
const today = () => new Date(Date.now() + 3600_000).toISOString().slice(0, 10);

/** End-of-day entry for orders taken offline. Choose services from the menu (prices fill in and can be edited) or add a custom line. */
export default function OfflineForm({ subs }: { subs: Sub[] }) {
  const router = useRouter();
  const [date, setDate] = useState(today()); const [time, setTime] = useState("12:00");
  const [q, setQ] = useState(""); const [found, setFound] = useState<Cust[]>([]); const [cust, setCust] = useState<Cust | null>(null);
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [lines, setLines] = useState<Line[]>([]); const [method, setMethod] = useState("cash"); const [paid, setPaid] = useState(""); const [notes, setNotes] = useState("");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  const total = lines.reduce((n, l) => n + l.price * l.qty, 0);

  useEffect(() => {
    if (cust || q.trim().length < 2) { setFound([]); return; }
    const t = setTimeout(() => fetch(`/api/admin/customers?q=${encodeURIComponent(q)}`).then((r) => r.json()).then((j) => setFound(j.customers ?? [])).catch(() => setFound([])), 250);
    return () => clearTimeout(t);
  }, [q, cust]);

  const add = (id: string) => { const s = subs.find((x) => x.id === id); if (s) setLines((l) => [...l, { sub: s.id, name: s.name, qty: 1, price: s.price, mins: s.mins }]); };
  const upd = (i: number, patch: Partial<Line>) => setLines((l) => l.map((x, n) => (n === i ? { ...x, ...patch } : x)));

  async function save() {
    setBusy(true); setMsg("");
    const r = await fetch("/api/admin/offline", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date, time, customerId: cust?.id, name, phone, items: lines.map((l) => ({ sub: l.sub || undefined, name: l.name, qty: l.qty, price: l.price, mins: l.mins })), method, paid: paid === "" ? total : Number(paid), notes }) });
    const j = await r.json().catch(() => ({})); setBusy(false);
    if (!r.ok) { setMsg(j.error ?? "Something went wrong."); return; }
    setMsg(`Saved as ${j.reference}.`); setLines([]); setPaid(""); setNotes(""); setName(""); setPhone(""); setCust(null); setQ(""); router.refresh();
  }

  return (
    <div className="acard">
      <h2>Record an offline order</h2>
      <div className="aform">
        <label className="fld"><span>Date</span><input type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="fld"><span>Time</span><input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
        {cust ? <div className="fld wide"><span>Customer</span><div className="chips"><button type="button" onClick={() => { setCust(null); setQ(""); }}>{cust.full_name} · {cust.phone} ×</button></div></div> : (<>
          <label className="fld wide"><span>Existing customer? Search to link this order to their account <i>(optional)</i></span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" /></label>
          {found.length > 0 && <ul className="pick-list wide">{found.map((c) => <li key={c.id}><button type="button" onClick={() => { setCust(c); setFound([]); }}><span><b>{c.full_name}</b><small>{c.email} · {c.phone}</small></span></button></li>)}</ul>}
          <label className="fld"><span>Or walk-in name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Customer name" /></label>
          <label className="fld"><span>Phone <i>(optional)</i></span><input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" /></label>
        </>)}
      </div>

      <h3 className="ofl-h">Services</h3>
      <ul className="ofl">{lines.map((l, i) => (
        <li key={i}>
          <input value={l.name} onChange={(e) => upd(i, { name: e.target.value })} aria-label="Service" />
          <label>People<input type="number" min={1} max={10} value={l.qty} onChange={(e) => upd(i, { qty: Number(e.target.value) || 1 })} /></label>
          <label>Price (₦)<input type="number" min={0} value={l.price} onChange={(e) => upd(i, { price: Number(e.target.value) || 0 })} /></label>
          <button type="button" className="link" onClick={() => setLines((x) => x.filter((_, n) => n !== i))}>Remove</button>
        </li>))}
      </ul>
      <div className="inline-form">
        <label className="fld"><span>Add from the menu</span><select value="" onChange={(e) => { add(e.target.value); e.target.value = ""; }}><option value="">Choose a service…</option>{subs.map((s) => <option key={s.id} value={s.id}>{s.name} · ₦{s.price.toLocaleString("en-NG")}</option>)}</select></label>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLines((l) => [...l, { sub: "", name: "", qty: 1, price: 0, mins: 60 }])}>+ Custom line</button>
      </div>

      <div className="aform" style={{ marginTop: "1rem" }}>
        <label className="fld"><span>Paid by</span><select value={method} onChange={(e) => setMethod(e.target.value)}><option value="cash">Cash</option><option value="transfer">Bank transfer</option><option value="pos">POS</option></select></label>
        <label className="fld"><span>Amount received (₦)</span><input type="number" min={0} value={paid} placeholder={String(total)} onChange={(e) => setPaid(e.target.value)} /></label>
        <label className="fld wide"><span>Notes <i>(optional)</i></span><input value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      </div>
      <p className="ofl-total">Total <b>₦{total.toLocaleString("en-NG")}</b></p>
      {msg && <p className="note" role="status">{msg}</p>}
      <div className="row"><button type="button" className="btn btn-dark" disabled={busy || !lines.length || !lines.every((l) => l.name.trim()) || (!cust && name.trim().length < 2)} onClick={save}>Save order</button></div>
    </div>
  );
}
