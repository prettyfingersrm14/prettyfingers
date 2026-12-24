import type { SupabaseClient } from "@supabase/supabase-js";
import { sendMailDetailed } from "./mail";
import { emailFor, type EmailData } from "./email-templates";

/* eslint-disable @typescript-eslint/no-explicit-any */
export const dailyLimit = () => Number(process.env.MAIL_DAILY_LIMIT ?? 500);
/** Emails kept back for confirmations, reminders and receipts so a big mailing can never block them. */
export const reserve = () => Number(process.env.MAIL_RESERVE ?? 60);

export async function sentLast24h(db: SupabaseClient) {
  const { count } = await db.from("mail_log").select("id", { count: "exact", head: true }).gte("sent_at", new Date(Date.now() - 86_400_000).toISOString());
  return count ?? 0;
}

export async function enqueue(db: SupabaseClient, recipients: { email: string; name?: string | null }[], subject: string, data: EmailData) {
  const batch = crypto.randomUUID();
  const rows = recipients.map((r) => ({ batch_id: batch, to_email: r.email, to_name: r.name ?? null, subject, payload: { ...data, name: r.name ?? "" } }));
  for (let i = 0; i < rows.length; i += 500) { const { error } = await db.from("mail_queue").insert(rows.slice(i, i + 500)); if (error) throw new Error(error.message); }
  return batch;
}

const isLimitError = (e = "") => /daily user sending|sending limit|quota|5\.4\.5|too many (messages|recipients)|rate/i.test(e);

/** Sends queued mail in a small batch, never beyond the rolling 24-hour allowance. Anything left waits and is picked up by the next run (cron). */
export async function processQueue(db: SupabaseClient, maxBatch = 20, budgetMs = 8000) {
  const used = await sentLast24h(db);
  let allowed = Math.max(0, dailyLimit() - reserve() - used);
  let sent = 0, failed = 0, stoppedForLimit = false;
  const t0 = Date.now();
  while (allowed > 0 && sent + failed < maxBatch && Date.now() - t0 < budgetMs) {
    const { data } = await db.from("mail_queue").select("*").eq("status", "pending").order("created_at").limit(1);
    const row = data?.[0] as any;
    if (!row) break;
    const { html } = emailFor("custom", row.payload as EmailData);
    const r = await sendMailDetailed({ to: row.to_email, subject: row.subject, html }, "campaign");
    if (r.ok) { await db.from("mail_queue").update({ status: "sent", sent_at: new Date().toISOString(), attempts: row.attempts + 1, error: null }).eq("id", row.id); sent++; allowed--; }
    else if (isLimitError(r.error)) { await db.from("mail_queue").update({ error: r.error }).eq("id", row.id); stoppedForLimit = true; break; }
    else { const dead = row.attempts + 1 >= 3; await db.from("mail_queue").update({ status: dead ? "failed" : "pending", attempts: row.attempts + 1, error: r.error }).eq("id", row.id); if (dead) failed++; else break; }
  }
  const { count } = await db.from("mail_queue").select("id", { count: "exact", head: true }).eq("status", "pending");
  return { sent, failed, pending: count ?? 0, stoppedForLimit, usedToday: used + sent, limit: dailyLimit(), allowedLeft: Math.max(0, allowed) };
}
