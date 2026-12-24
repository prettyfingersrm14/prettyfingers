"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowser } from "@/lib/supabase/browser";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function ProfileForm({ id, email, name, phone, consent, bMonth, bDay }: { id: string; email: string; name: string; phone: string; consent: boolean; bMonth: number | null; bDay: number | null }) {
  const router = useRouter();
  const [f, setF] = useState({ name, phone, consent, bm: bMonth ?? 0, bd: bDay ?? 0 });
  const [msg, setMsg] = useState(""); const [pw, setPw] = useState(""); const [pwMsg, setPwMsg] = useState(""); const [del, setDel] = useState("");

  async function save(e: FormEvent) {
    e.preventDefault(); setMsg("");
    if (f.phone.replace(/\D/g, "").length < 7) { setMsg("Please enter a phone number we can reach you on."); return; }
    const { error } = await createBrowser().from("profiles").update({ full_name: f.name.trim(), phone: f.phone.trim(), marketing_consent: f.consent, ...(bMonth ? {} : { birth_month: f.bm || null, birth_day: f.bd || null }) }).eq("id", id);
    setMsg(error ? "Could not save your details." : "Details saved."); if (!error) router.refresh();
  }
  async function changePw(e: FormEvent) {
    e.preventDefault(); setPwMsg("");
    const { error } = await createBrowser().auth.updateUser({ password: pw });
    setPwMsg(error ? error.message : "Password updated."); if (!error) setPw("");
  }
  async function requestDelete() {
    if (!confirm("Ask us to delete your account and personal data? We'll confirm by email.")) return;
    const r = await fetch("/api/account/delete-request", { method: "POST" });
    setDel(r.ok ? "Request sent. We'll be in touch to confirm." : "Could not send the request. Please contact us.");
  }
  return (
    <div className="prof">
      <form className="acard2 cf" onSubmit={save}>
        <h2>Your details</h2>
        <label className="fld"><span>Full name</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} autoComplete="name" /></label>
        <label className="fld"><span>Email</span><input value={email} disabled /></label>
        <label className="fld"><span>Phone or WhatsApp</span><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} type="tel" required pattern="[+]?[0-9 ()\-]{7,20}" autoComplete="tel" /></label>
        {bMonth && bDay ? <div className="fld"><span>Birthday</span><input value={`${bDay} ${MONTHS[bMonth - 1]}`} disabled /><small className="muted">To change your birthday, please contact us.</small></div>
          : <div className="cf-grid"><label className="fld"><span>Birthday month</span><select value={f.bm || ""} onChange={(e) => setF({ ...f, bm: Number(e.target.value) })}><option value="">Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label><label className="fld"><span>Day</span><select value={f.bd || ""} onChange={(e) => setF({ ...f, bd: Number(e.target.value) })}><option value="">Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label></div>}
        <label className="check"><input type="checkbox" checked={f.consent} onChange={(e) => setF({ ...f, consent: e.target.checked })} /><span>Send me offers and news now and then.</span></label>
        {msg && <p className="note" role="status">{msg}</p>}
        <button className="btn btn-dark cf-send">Save changes</button>
      </form>
      <form className="acard2 cf" onSubmit={changePw}>
        <h2>Password</h2>
        <label className="fld"><span>New password</span><input type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} required autoComplete="new-password" placeholder="At least 8 characters" /></label>
        {pwMsg && <p className="note" role="status">{pwMsg}</p>}
        <button className="btn btn-ghost cf-send">Update password</button>
      </form>
      <div className="acard2">
        <h2>Your data</h2>
        <p className="muted">You can ask us to delete your account and personal data at any time. Appointment records we must keep for our accounts are anonymised.</p>
        {del && <p className="note" role="status">{del}</p>}
        <button type="button" className="btn btn-ghost btn-sm" onClick={requestDelete}>Request account deletion</button>
      </div>
    </div>
  );
}
