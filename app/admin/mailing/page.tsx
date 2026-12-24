import { requireAdmin } from "@/lib/admin";
import { dailyLimit, reserve, sentLast24h } from "@/lib/mail-queue";
import { fmtWhen } from "@/lib/time";
import MailComposer from "@/components/admin/MailComposer";
import MailActions from "@/components/admin/MailActions";
import { Card, Page, Stat } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Mailing({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const { page, size, from } = pageOf(sp, 8);
  const [used, { data: rows }] = await Promise.all([sentLast24h(db), db.from("mail_queue").select("batch_id,subject,status,created_at").order("created_at", { ascending: false }).limit(2000)]);
  const batches = new Map<string, { subject: string; at: string; sent: number; pending: number; failed: number; total: number }>();
  (rows ?? []).forEach((r: any) => { const b = batches.get(r.batch_id) ?? { subject: r.subject, at: r.created_at, sent: 0, pending: 0, failed: 0, total: 0 }; b.total++; if (r.status === "sent") b.sent++; else if (r.status === "pending") b.pending++; else if (r.status === "failed") b.failed++; batches.set(r.batch_id, b); });
  const pending = [...batches.values()].reduce((n, b) => n + b.pending, 0), left = Math.max(0, dailyLimit() - reserve() - used);
  return (
    <Page title="Mailing" lede="Write to customers from here instead of Gmail. Emails use the Pretty Fingers design and send through your own mail account.">
      <div className="astats"><Stat label="Sent in the last 24 hours" value={`${used} / ${dailyLimit()}`} hint="all emails, including confirmations" /><Stat label="Mailing allowance left" value={left} hint={`${reserve()} kept back for booking emails`} /><Stat label="Waiting in the queue" value={pending} hint="sends automatically" /></div>
      <p className="note">Gmail allows about {dailyLimit()} emails a day. If a mailing is bigger than today's allowance, it sends what it can, then continues automatically (every 15 minutes, once the daily allowance frees up) until everyone has been emailed. Booking emails always have room.</p>
      <MailComposer />
      <Card title="Recent mailings" action={<MailActions pending={pending} />}>
        <div className="tablewrap"><table className="atable"><thead><tr><th>Subject</th><th>Created</th><th>Sent</th><th>Waiting</th><th>Failed</th><th></th></tr></thead><tbody>
          {[...batches.entries()].slice(from, from + size).map(([id, b]) => <tr key={id}><td>{b.subject}</td><td>{fmtWhen(b.at)}</td><td>{b.sent} / {b.total}</td><td>{b.pending}</td><td>{b.failed}</td><td>{b.pending > 0 && <MailActions batch={id} pending={b.pending} />}</td></tr>)}
          {!batches.size && <tr><td colSpan={6} className="muted">No mailings yet.</td></tr>}
        </tbody></table></div>
        <Pager page={page} size={size} total={batches.size} base="/admin/mailing" />
      </Card>
    </Page>
  );
}
