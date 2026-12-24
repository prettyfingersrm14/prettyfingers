import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { enqueue, processQueue } from "@/lib/mail-queue";
import { siteUrl } from "@/lib/site-url";

/* eslint-disable @typescript-eslint/no-explicit-any */
const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/;

export async function POST(req: Request) {
  const { db } = await requireAdmin();
  const b = await req.json().catch(() => ({}));

  if (b.action === "process") return NextResponse.json(await processQueue(db, 25, 8000));
  if (b.action === "cancel") { await db.from("mail_queue").update({ status: "cancelled" }).eq("batch_id", b.batch).eq("status", "pending"); return NextResponse.json({ ok: true }); }

  const subject = String(b.subject ?? "").trim().slice(0, 150), message = String(b.message ?? "").trim().slice(0, 8000);
  if (subject.length < 3 || message.length < 5) return NextResponse.json({ error: "Please add a subject and a message." }, { status: 400 });

  let people: { email: string; name: string | null }[] = [];
  if (b.mode === "all") {
    let q = db.from("profiles").select("email,full_name,marketing_consent").not("email", "is", null);
    if (b.onlyConsented !== false) q = q.eq("marketing_consent", true);
    people = ((await q).data ?? []).map((p: any) => ({ email: p.email, name: p.full_name }));
  } else if (b.mode === "selected") {
    const ids = (Array.isArray(b.ids) ? b.ids : []).slice(0, 2000);
    people = ((await db.from("profiles").select("email,full_name").in("id", ids).not("email", "is", null)).data ?? []).map((p: any) => ({ email: p.email, name: p.full_name }));
  } else {
    const emails = String(b.emails ?? "").split(/[\s,;]+/).map((e: string) => e.trim().toLowerCase()).filter((e: string) => EMAIL.test(e));
    const { data } = await db.from("profiles").select("email,full_name").in("email", emails.length ? emails : ["-"]);
    const known = new Map((data ?? []).map((p: any) => [String(p.email).toLowerCase(), p.full_name]));
    people = emails.map((e: string) => ({ email: e, name: known.get(e) ?? null }));
  }
  const seen = new Set<string>(), recipients = people.filter((p) => { const k = p.email.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 5000);
  if (!recipients.length) return NextResponse.json({ error: "No recipients matched. Check the list or the consent filter." }, { status: 400 });

  const url = String(b.buttonUrl ?? "").trim();
  const batch = await enqueue(db, recipients, subject, { subject, message, buttonLabel: String(b.buttonLabel ?? "").slice(0, 40), buttonUrl: /^https?:\/\//.test(url) ? url : url ? `${siteUrl(req)}${url.startsWith("/") ? url : `/${url}`}` : "", offers: b.mode === "all" });
  const r = await processQueue(db, 15, 7000);
  return NextResponse.json({ batch, total: recipients.length, ...r });
}
