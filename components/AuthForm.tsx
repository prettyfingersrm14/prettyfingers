"use client";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createBrowser } from "@/lib/supabase/browser";

const safe = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "/account");

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default function AuthForm({ mode, next, refCode = "" }: { mode: "login" | "signup"; next: string; refCode?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState(false);
  const target = safe(next);
  const q = next !== "/account" ? `?next=${encodeURIComponent(next)}` : "";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")).trim(), password = String(f.get("password"));
    if (mode === "signup") { const m = Number(f.get("bmonth")), d = Number(f.get("bday")); if (!m || !d || d > new Date(2024, m, 0).getDate()) { setErr("Please choose a valid birthday (day and month)."); return; } }
    if (mode === "signup" && String(f.get("phone")).replace(/\D/g, "").length < 7) { setErr("Please enter a phone number we can reach you on."); return; }
    setBusy(true); setErr("");
    const sb = createBrowser();
    if (mode === "login") {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) { setErr(error.message === "Invalid login credentials" ? "That email and password don't match." : error.message); setBusy(false); return; }
      router.replace(target); router.refresh();
    } else {
      const { data, error } = await sb.auth.signUp({
        email, password,
        options: { emailRedirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent(target)}`, data: { full_name: String(f.get("name")).trim(), phone: String(f.get("phone")).trim(), marketing_consent: f.get("consent") === "on", birth_month: Number(f.get("bmonth")), birth_day: Number(f.get("bday")), ref: String(f.get("ref") ?? "").trim() } },
      });
      if (error) { setErr(error.message); setBusy(false); return; }
      if (data.session) { router.replace(target); router.refresh(); } else { setSent(true); setBusy(false); }
    }
  }

  if (sent) return <div className="cf-done" role="status"><h3>Check your email.</h3><p className="lede">We've sent a link to confirm your address. Open it and you'll be signed in and taken straight back to your booking.</p></div>;

  return (
    <form className="cf" onSubmit={submit}>
      {mode === "signup" && (
        <div className="cf-grid">
          <label className="fld"><span>Full name</span><input name="name" required minLength={2} autoComplete="name" placeholder="Ada Obi" /></label>
          <label className="fld"><span>Phone or WhatsApp</span><input name="phone" type="tel" required pattern="[+]?[0-9 ()\-]{7,20}" title="Enter a phone number, e.g. +234 801 234 5678" autoComplete="tel" placeholder="+234 …" /></label>
        </div>
      )}
      <label className="fld"><span>Email</span><input name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
      <label className="fld"><span>Password</span><input name="password" type="password" required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} placeholder={mode === "signup" ? "At least 8 characters" : "Your password"} /></label>
      {mode === "signup" && <p className="muted hint">We use your phone number only to confirm or follow up on your appointments.</p>}
      {mode === "signup" && (
        <div className="cf-grid">
          <label className="fld"><span>Birthday month</span><select name="bmonth" required defaultValue=""><option value="" disabled>Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select></label>
          <label className="fld"><span>Day</span><select name="bday" required defaultValue=""><option value="" disabled>Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</select></label>
        </div>
      )}
      {mode === "signup" && <p className="muted hint">We'll treat you to a birthday offer. We only keep the day and month.</p>}
      {mode === "signup" && <label className="fld"><span>Referral code <i>(optional)</i></span><input name="ref" defaultValue={refCode} maxLength={12} placeholder="From a friend" style={{ textTransform: "uppercase" }} /></label>}
      {mode === "signup" && <label className="check"><input type="checkbox" name="consent" /> <span>Send me offers and news now and then (optional).</span></label>}
      {err && <p className="cf-err" role="alert">{err}</p>}
      {mode === "login" && <p className="auth-alt"><Link href="/forgot">Forgot your password?</Link></p>}
      <button className="btn btn-dark cf-send" disabled={busy}>{busy ? "One moment…" : mode === "login" ? "Sign in" : "Create account"}</button>
      <p className="muted auth-alt">{mode === "login" ? <>New here? <Link href={`/signup${q}`}>Create an account</Link></> : <>Already have an account? <Link href={`/login${q}`}>Sign in</Link></>}</p>
    </form>
  );
}
