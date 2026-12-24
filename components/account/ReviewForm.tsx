"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function ReviewForm({ services }: { services: string[] }) {
  const router = useRouter();
  const [rating, setRating] = useState(5); const [body, setBody] = useState(""); const [service, setService] = useState("");
  const [msg, setMsg] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg("");
    const r = await fetch("/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rating, body, service }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setMsg(j.error ?? "Something went wrong."); return; }
    setDone(true); setBody(""); router.refresh();
  }
  if (done) return <div className="cf-done" role="status"><h3>Thank you!</h3><p className="lede">Your review will appear on the site once it's been checked.</p><button type="button" className="btn btn-ghost btn-sm" onClick={() => setDone(false)}>Write another</button></div>;
  return (
    <form className="cf" onSubmit={submit}>
      <div><span className="lbl">Your rating</span><div className="stars-in" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-label={`${n} stars`} aria-checked={n === rating} role="radio" className={n <= rating ? "on" : ""} onClick={() => setRating(n)}>★</button>)}</div></div>
      <label className="fld"><span>What was it for? <i>(optional)</i></span><select value={service} onChange={(e) => setService(e.target.value)}><option value="">Pretty Fingers in general</option>{services.map((s) => <option key={s}>{s}</option>)}</select></label>
      <label className="fld"><span>Your review</span><textarea rows={5} maxLength={1000} required minLength={5} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What stood out? How do the nails feel, how was the experience?" /></label>
      {msg && <p className="cf-err" role="alert">{msg}</p>}
      <button className="btn btn-dark cf-send" disabled={busy}>{busy ? "Sending…" : "Submit review"}</button>
    </form>
  );
}
