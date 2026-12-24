"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function MailActions({ batch, pending }: { batch?: string; pending: number }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  async function run(body: object, ok: string) { setBusy(true); const r = await fetch("/api/admin/mailing", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); setBusy(false); setMsg(r.ok ? (j.sent !== undefined ? `Sent ${j.sent}. ${j.pending} still queued.${j.stoppedForLimit ? " Daily limit reached." : ""}` : ok) : j.error ?? "Failed."); router.refresh(); }
  return <span className="inline">{!batch && pending > 0 && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => run({ action: "process" }, "")}>Send next batch now</button>}{batch && <button type="button" className="link" disabled={busy} onClick={() => confirm("Stop sending the remaining emails in this mailing?") && run({ action: "cancel", batch }, "Cancelled.")}>Cancel remaining</button>}{msg && <small className="muted">{msg}</small>}</span>;
}
