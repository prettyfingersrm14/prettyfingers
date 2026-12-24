import nodemailer from "nodemailer";
import { createAdmin } from "./supabase/admin";
import { emailFor, type EmailData, type EmailKind } from "./email-templates";
export const OWNER_EMAIL = process.env.CONTACT_TO ?? "prettyfingersrm14@gmail.com";

async function logSent(to: string, kind?: string) {
  try { if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) await createAdmin().from("mail_log").insert({ to_email: to, kind: kind ?? null }); } catch { /* logging is best-effort */ }
}

/** Sends one email. `error` carries the SMTP message so callers can spot a daily-limit refusal. */
export async function sendMailDetailed(o: { to: string; subject: string; html: string; replyTo?: string }, kind?: string): Promise<{ ok: boolean; error?: string }> {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) { console.log("[mail:dev, SMTP not configured]", o.subject, "->", o.to); return { ok: true }; }
  try {
    await nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT ?? 465), secure: Number(SMTP_PORT ?? 465) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, ...(process.env.SMTP_TLS_INSECURE === "true" ? { tls: { rejectUnauthorized: false } } : {}) })
      .sendMail({ from: `"Pretty Fingers" <${SMTP_USER}>`, ...o });
    await logSent(o.to, kind);
    return { ok: true };
  } catch (e) { console.error("mail failed", e); return { ok: false, error: e instanceof Error ? e.message : String(e) }; }
}

export async function sendMail(o: { to: string; subject: string; html: string; replyTo?: string }, kind?: string): Promise<boolean> {
  return (await sendMailDetailed(o, kind)).ok;
}

export const sendTemplate = (to: string, kind: EmailKind, d: EmailData, replyTo?: string) => sendMail({ to, ...emailFor(kind, d), replyTo }, kind);
