"use client";
import { useState, type FormEvent } from "react";
import { createBrowser } from "@/lib/supabase/browser";

export function ForgotForm() {
  const [sent, setSent] = useState(false); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    const { error } = await createBrowser().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/reset` });
    setBusy(false); if (error) setErr(error.message); else setSent(true);
  }
  if (sent) return <div className="cf-done" role="status"><h3>Check your email.</h3><p className="lede">If an account exists for that address, a reset link is on its way.</p></div>;
  return <form className="cf" onSubmit={submit}><label className="fld"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>{err && <p className="cf-err">{err}</p>}<button className="btn btn-dark cf-send" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button></form>;
}

export function ResetForm() {
  const [err, setErr] = useState(""); const [done, setDone] = useState(false); const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr("");
    const { error } = await createBrowser().auth.updateUser({ password: String(new FormData(e.currentTarget).get("password")) });
    setBusy(false); if (error) setErr(error.message); else setDone(true);
  }
  if (done) return <div className="cf-done" role="status"><h3>Password updated.</h3><p className="lede">You're signed in. <a className="text-link" href="/account">Go to your account</a></p></div>;
  return <form className="cf" onSubmit={submit}><label className="fld"><span>New password</span><input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="At least 8 characters" /></label>{err && <p className="cf-err">{err}</p>}<button className="btn btn-dark cf-send" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button></form>;
}
