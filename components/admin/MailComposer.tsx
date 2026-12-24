"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { emailFor } from "@/lib/email-templates";

type Cust = { id: string; full_name: string; email: string; phone: string | null; marketing_consent: boolean };
type Result = { total?: number; sent?: number; pending?: number; stoppedForLimit?: boolean; error?: string; limit?: number; usedToday?: number };

export default function MailComposer() {
  const router = useRouter();
  const [mode, setMode] = useState<"all" | "selected" | "emails">("selected");
  const [q, setQ] = useState(""); const [found, setFound] = useState<Cust[]>([]);
  const [picked, setPicked] = useState<Cust[]>([]);
  const [emails, setEmails] = useState(""); const [onlyConsented, setOnlyConsented] = useState(true);
  const [subject, setSubject] = useState(""); const [message, setMessage] = useState("Hi {name},\n\n"); const [buttonLabel, setButtonLabel] = useState(""); const [buttonUrl, setButtonUrl] = useState("");
  const [busy, setBusy] = useState(false); const [res, setRes] = useState<Result | null>(null);

  useEffect(() => {
    if (mode !== "selected") return;
    const t = setTimeout(() => { fetch(`/api/admin/customers?q=${encodeURIComponent(q)}`).then((r) => r.json()).then((j) => setFound(j.customers ?? [])).catch(() => setFound([])); }, 250);
    return () => clearTimeout(t);
  }, [q, mode]);

  const preview = useMemo(() => emailFor("custom", { name: "Ada Obi", subject, message, buttonLabel, buttonUrl: buttonUrl || (buttonLabel ? "#" : ""), offers: mode === "all" }).html, [subject, message, buttonLabel, buttonUrl, mode]);
  const toggle = (c: Cust) => setPicked((p) => (p.some((x) => x.id === c.id) ? p.filter((x) => x.id !== c.id) : [...p, c]));
  const ready = subject.trim().length >= 3 && message.trim().length >= 5 && (mode === "all" || (mode === "selected" ? picked.length > 0 : emails.trim().length > 4));

  async function send() {
    if (mode === "all" && !confirm(onlyConsented ? "Send to every customer who agreed to offers?" : "Send to EVERY customer, including those who didn't agree to offers? This isn't recommended for promotions.")) return;
    setBusy(true); setRes(null);
    const r = await fetch("/api/admin/mailing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, ids: picked.map((p) => p.id), emails, onlyConsented, subject, message, buttonLabel, buttonUrl }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false); setRes(r.ok ? j : { error: j.error ?? "Something went wrong." });
    if (r.ok) router.refresh();
  }

  return (
    <div className="mailer">
      <div className="acard">
        <h2>Who is it for?</h2>
        <div className="seg" role="radiogroup" aria-label="Recipients">
          {([["selected", "Search customers"], ["emails", "Type emails"], ["all", "All customers"]] as const).map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={mode === v} className={mode === v ? "on" : ""} onClick={() => setMode(v)}>{l}</button>)}
        </div>
        {mode === "selected" && (<>
          <label className="fld"><span>Search by name, email or phone</span><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Start typing…" /></label>
          <ul className="pick-list">{found.map((c) => { const on = picked.some((x) => x.id === c.id); return <li key={c.id}><button type="button" className={on ? "on" : ""} onClick={() => toggle(c)}><span className="tick">{on ? "✓" : ""}</span><span><b>{c.full_name || "No name"}</b><small>{c.email}{c.phone ? ` · ${c.phone}` : ""}</small></span></button></li>; })}{!found.length && <li className="muted">No matches.</li>}</ul>
          {picked.length > 0 && <div className="chips">{picked.map((c) => <button type="button" key={c.id} onClick={() => toggle(c)}>{c.full_name || c.email} ×</button>)}</div>}
        </>)}
        {mode === "emails" && <label className="fld"><span>Email addresses (separate with commas, spaces or new lines)</span><textarea rows={4} value={emails} onChange={(e) => setEmails(e.target.value)} placeholder="ada@example.com, ngozi@example.com" /></label>}
        {mode === "all" && <label className="check"><input type="checkbox" checked={onlyConsented} onChange={(e) => setOnlyConsented(e.target.checked)} /><span>Only customers who agreed to offers and news (recommended for promotions)</span></label>}

        <h2 style={{ marginTop: "1.4rem" }}>Your message</h2>
        <label className="fld"><span>Subject</span><input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={150} placeholder="A little something for your next set" /></label>
        <label className="fld"><span>Message <i>(use {"{name}"} for their first name)</i></span><textarea rows={8} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={8000} /></label>
        <div className="cf-grid"><label className="fld"><span>Button text <i>(optional)</i></span><input value={buttonLabel} onChange={(e) => setButtonLabel(e.target.value)} maxLength={40} placeholder="Book now" /></label><label className="fld"><span>Button link</span><input value={buttonUrl} onChange={(e) => setButtonUrl(e.target.value)} placeholder="/book or https://…" /></label></div>
        {res?.error && <p className="cf-err" role="alert">{res.error}</p>}
        {res && !res.error && <p className="note" role="status">{res.stoppedForLimit ? "Daily sending limit reached. " : ""}Sent {res.sent} of {res.total}. {res.pending ? `${res.pending} are queued and will send automatically as the daily allowance allows.` : "All done."}</p>}
        <div className="row"><button type="button" className="btn btn-dark" disabled={!ready || busy} onClick={send}>{busy ? "Sending…" : "Send"}</button></div>
      </div>
      <div className="acard prev"><h2>Preview</h2><iframe title="Email preview" srcDoc={preview} /></div>
    </div>
  );
}
