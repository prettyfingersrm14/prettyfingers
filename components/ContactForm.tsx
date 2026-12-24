"use client";
import { useState, type FormEvent } from "react";

const topics = ["Booking", "Home visit", "Custom design", "Something else"];
type State = "idle" | "sending" | "sent" | "error";

export default function ContactForm() {
  const [topic, setTopic] = useState(topics[0]);
  const [state, setState] = useState<State>("idle");
  const [err, setErr] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending"); setErr("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...Object.fromEntries(fd), topic }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Something went wrong.");
      setState("sent");
    } catch (x) { setErr(x instanceof Error ? x.message : "Something went wrong."); setState("error"); }
  }

  if (state === "sent") return (
    <div className="cf-done" role="status">
      <svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l8 8 14-16" /></svg>
      <h3>Message sent.</h3>
      <p className="lede">Thank you. We'll reply to the email you gave us, usually within a day.</p>
    </div>
  );

  return (
    <form className="cf" onSubmit={submit} noValidate>
      <fieldset className="cf-topics"><legend>What's it about?</legend>
        {topics.map((t) => (
          <label key={t} className={topic === t ? "on" : ""}><input type="radio" name="topic-ui" checked={topic === t} onChange={() => setTopic(t)} />{t}</label>
        ))}
      </fieldset>
      <div className="cf-grid">
        <label className="fld"><span>Your name</span><input name="name" autoComplete="name" required minLength={2} maxLength={80} placeholder="Ada Obi" /></label>
        <label className="fld"><span>Email</span><input name="email" type="email" autoComplete="email" required maxLength={120} placeholder="you@example.com" /></label>
      </div>
      <label className="fld"><span>Phone or WhatsApp <i>(optional)</i></span><input name="phone" type="tel" autoComplete="tel" maxLength={30} placeholder="+234 …" /></label>
      <label className="fld"><span>Your message</span><textarea name="message" required minLength={5} maxLength={3000} rows={6} placeholder="Tell us what you have in mind: the set, the occasion, the date." /></label>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {state === "error" && <p className="cf-err" role="alert">{err}</p>}
      <button className="btn btn-dark cf-send" disabled={state === "sending"}>{state === "sending" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
