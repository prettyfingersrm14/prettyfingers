"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowser } from "@/lib/supabase/browser";
import { fmtWhen } from "@/lib/time";
import SlotPicker from "./SlotPicker";

/* eslint-disable @typescript-eslint/no-explicit-any */
const naira = (k: number) => "₦" + (k / 100).toLocaleString("en-NG");
const STATUS: Record<string, string> = { pending: "Awaiting payment", awaiting_approval: "Awaiting approval", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled", no_show: "Missed", expired: "Expired" };
type Tab = "appointments" | "reviews" | "profile";

export default function AccountView({ user, bookings, windowHours, openWeekdays, days }: {
  user: { id: string; email: string; name: string; phone: string; consent: boolean }; bookings: any[]; windowHours: number; openWeekdays: number[]; days: number;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("appointments");
  const [msg, setMsg] = useState("");
  const [resched, setResched] = useState<any | null>(null);
  const [slot, setSlot] = useState({ date: "", time: "" });
  const [rv, setRv] = useState<{ ref: string; rating: number; body: string } | null>(null);
  const [profile, setProfile] = useState({ name: user.name, phone: user.phone, consent: user.consent });
  const now = Date.now();
  const upcoming = bookings.filter((b) => ["pending", "awaiting_approval", "confirmed"].includes(b.status) && new Date(b.ends_at ?? b.starts_at).getTime() > now - 3600_000).reverse();
  const history = bookings.filter((b) => !upcoming.includes(b));
  const canChange = (b: any) => new Date(b.starts_at).getTime() - now >= windowHours * 3600_000;
  const paid = (b: any) => (b.payments ?? []).filter((p: any) => p.status === "success").reduce((n: number, p: any) => n + p.amount_kobo, 0);

  async function call(url: string, body: object, ok: string) {
    setMsg("");
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error ?? "Something went wrong."); return false; }
    setMsg(ok); router.refresh(); return true;
  }
  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    const { error } = await createBrowser().from("profiles").update({ full_name: profile.name.trim(), phone: profile.phone.trim(), marketing_consent: profile.consent }).eq("id", user.id);
    setMsg(error ? "Could not save your details." : "Details saved."); if (!error) router.refresh();
  }
  async function signOut() { await createBrowser().auth.signOut(); router.replace("/"); router.refresh(); }

  const Card = ({ b }: { b: any }) => {
    const live = ["pending", "awaiting_approval", "confirmed"].includes(b.status), reviewed = !!(b.reviews?.length ?? b.reviews?.id);
    return (
      <article className="appt">
        <div className="appt-top"><div><h3>{b.sub_services?.name}</h3><p className="muted">{b.sub_services?.categories?.name} · {b.kind === "home" ? "At your place" : "At the studio"}</p></div><span className={`badge s-${b.status}`}>{STATUS[b.status]}</span></div>
        <p className="appt-when">{fmtWhen(b.starts_at)}</p>
        {b.kind === "home" && <p className="muted">{b.address}</p>}
        <p className="muted appt-pay">Total {naira(b.total_kobo)}{paid(b) > 0 ? ` · paid ${naira(paid(b))}` : ""} · Ref {b.reference}</p>
        <div className="row" style={{ marginTop: ".9rem" }}>
          {live && (canChange(b) ? <>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setResched(b); setSlot({ date: "", time: "" }); }}>Reschedule</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => confirm("Cancel this appointment?") && call("/api/bookings/cancel", { reference: b.reference }, "Appointment cancelled.")}>Cancel</button>
          </> : <p className="muted note">Within {windowHours} hours of the appointment, please contact us to make changes.</p>)}
          {b.status === "completed" && !reviewed && <button type="button" className="btn btn-accent btn-sm" onClick={() => { setTab("reviews"); setRv({ ref: b.reference, rating: 5, body: "" }); }}>Leave a review</button>}
        </div>
      </article>
    );
  };

  const reviews = bookings.flatMap((b) => [b.reviews].flat().filter(Boolean).map((r: any) => ({ ...r, name: b.sub_services?.name })));
  const toReview = bookings.filter((b) => b.status === "completed" && !([b.reviews].flat().filter(Boolean).length));
  return (
    <section className="acct"><div className="wrap">
      <div className="acct-head"><div><p className="kicker">Your account</p><h1 className="pf-title">Hello, {user.name.split(" ")[0] || "there"}.</h1></div><div className="row" style={{ marginTop: 0 }}><Link href="/book" className="btn btn-dark">Book an appointment</Link><button type="button" className="btn btn-ghost" onClick={signOut}>Sign out</button></div></div>
      <div className="filters" role="tablist">{(["appointments", "reviews", "profile"] as Tab[]).map((t) => <button type="button" key={t} role="tab" aria-selected={tab === t} className={tab === t ? "on" : ""} onClick={() => { setTab(t); setMsg(""); }}>{t[0].toUpperCase() + t.slice(1)}</button>)}</div>
      {msg && <p className="note" role="status">{msg}</p>}

      {tab === "appointments" && <div className="acct-cols">
        <div><h2 className="acct-h">Upcoming</h2>{upcoming.length ? upcoming.map((b) => <Card key={b.id} b={b} />) : <p className="muted">Nothing booked yet. <Link href="/book" className="text-link">Reserve your time</Link></p>}</div>
        <div><h2 className="acct-h">History</h2>{history.length ? history.map((b) => <Card key={b.id} b={b} />) : <p className="muted">Your past appointments will appear here.</p>}</div>
      </div>}

      {tab === "reviews" && <div className="acct-cols">
        <div><h2 className="acct-h">Share your experience</h2>
          {rv ? (
            <div className="ct-card cf">
              <p><b>{bookings.find((b) => b.reference === rv.ref)?.sub_services?.name}</b></p>
              <div className="stars-in" role="radiogroup" aria-label="Rating">{[1, 2, 3, 4, 5].map((n) => <button type="button" key={n} aria-label={`${n} stars`} className={n <= rv.rating ? "on" : ""} onClick={() => setRv({ ...rv, rating: n })}>★</button>)}</div>
              <label className="fld"><span>Your review</span><textarea rows={4} maxLength={1000} value={rv.body} onChange={(e) => setRv({ ...rv, body: e.target.value })} placeholder="What stood out? How do the nails feel?" /></label>
              <div className="row" style={{ marginTop: 0 }}><button type="button" className="btn btn-dark" onClick={async () => (await call("/api/reviews", { reference: rv.ref, rating: rv.rating, body: rv.body }, "Thank you! Your review will appear once approved.")) && setRv(null)}>Submit review</button><button type="button" className="btn btn-ghost" onClick={() => setRv(null)}>Cancel</button></div>
            </div>
          ) : toReview.length ? toReview.map((b) => <article className="appt" key={b.id}><h3>{b.sub_services?.name}</h3><p className="muted">{fmtWhen(b.starts_at)}</p><button type="button" className="btn btn-accent btn-sm" style={{ marginTop: ".8rem" }} onClick={() => setRv({ ref: b.reference, rating: 5, body: "" })}>Write a review</button></article>)
            : <p className="muted">Once an appointment is completed you can review it here.</p>}
        </div>
        <div><h2 className="acct-h">Your reviews</h2>{reviews.length ? reviews.map((r) => <article className="appt" key={r.id}><div className="appt-top"><h3>{r.name}</h3><span className={`badge ${r.approved ? "s-confirmed" : "s-pending"}`}>{r.approved ? "Published" : "Awaiting approval"}</span></div><p className="stars">{"★".repeat(r.rating)}</p><p>{r.body}</p></article>) : <p className="muted">No reviews yet.</p>}</div>
      </div>}

      {tab === "profile" && <form className="ct-card cf profile" onSubmit={saveProfile}>
        <label className="fld"><span>Full name</span><input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required minLength={2} /></label>
        <label className="fld"><span>Email</span><input value={user.email} disabled /></label>
        <label className="fld"><span>Phone or WhatsApp</span><input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} type="tel" required pattern="[+]?[0-9 ()\-]{7,20}" /></label>
        <label className="check"><input type="checkbox" checked={profile.consent} onChange={(e) => setProfile({ ...profile, consent: e.target.checked })} /><span>Send me offers and news now and then.</span></label>
        <button className="btn btn-dark cf-send">Save changes</button>
      </form>}

      {resched && <div className="lb light" role="dialog" aria-modal="true" onClick={() => setResched(null)}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <h3>Choose a new time</h3><p className="muted">{resched.sub_services?.name}</p>
          <SlotPicker subId={resched.sub_service_id} excludeRef={resched.reference} openWeekdays={openWeekdays} days={days} date={slot.date} time={slot.time} onChange={(d, t) => setSlot({ date: d, time: t })} />
          {msg && <p className="cf-err">{msg}</p>}
          <div className="row"><button type="button" className="btn btn-dark" disabled={!slot.time} onClick={async () => (await call("/api/bookings/reschedule", { reference: resched.reference, ...slot }, "Appointment rescheduled.")) && setResched(null)}>Confirm new time</button><button type="button" className="btn btn-ghost" onClick={() => setResched(null)}>Close</button></div>
        </div>
      </div>}
    </div></section>
  );
}
