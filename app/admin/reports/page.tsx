import { requireAdmin, money } from "@/lib/admin";
import { todayLagos, toDate, addDays, ymd } from "@/lib/time";
import { Card, Page, Stat, STATUS } from "@/components/admin/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Reports({ searchParams }: { searchParams: Promise<{ from?: string; to?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const today = todayLagos(), from = sp.from ?? today.slice(0, 7) + "-01", to = sp.to ?? today;
  const [pays, bks] = await Promise.all([
    db.from("payments").select("kind,amount_kobo,status,created_at, bookings(kind, title, sub_services(name))").gte("created_at", toDate(from, "00:00").toISOString()).lt("created_at", toDate(addDays(to, 1), "00:00").toISOString()),
    db.from("bookings").select("status").gte("starts_at", toDate(from, "00:00").toISOString()).lt("starts_at", toDate(addDays(to, 1), "00:00").toISOString()),
  ]);
  const ok = (pays.data ?? []).filter((p: any) => p.status === "success" || p.kind === "refund");
  const signed = (p: any) => (p.kind === "refund" ? -p.amount_kobo : p.amount_kobo);
  const gross = ok.filter((p: any) => p.kind !== "refund").reduce((n: number, p: any) => n + p.amount_kobo, 0), refunds = ok.filter((p: any) => p.kind === "refund").reduce((n: number, p: any) => n + p.amount_kobo, 0);
  const group = (key: (p: any) => string) => { const m = new Map<string, number>(); ok.forEach((p: any) => m.set(key(p), (m.get(key(p)) ?? 0) + signed(p))); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
  const byService = group((p) => p.bookings?.title ?? p.bookings?.sub_services?.name ?? "Other"), byKind = group((p) => (p.bookings?.kind === "home" ? "Home visits" : "Studio")), byDay = group((p) => ymd(new Date(p.created_at))).sort((a, b) => a[0].localeCompare(b[0]));
  const counts = new Map<string, number>(); (bks.data ?? []).forEach((b: any) => counts.set(b.status, (counts.get(b.status) ?? 0) + 1));
  const Table = ({ rows, head }: { rows: [string, number][]; head: string }) => <div className="tablewrap"><table className="atable"><thead><tr><th>{head}</th><th>Net revenue</th></tr></thead><tbody>{rows.map(([k, v]) => <tr key={k}><td>{k}</td><td>{money(v)}</td></tr>)}{!rows.length && <tr><td colSpan={2} className="muted">No payments in this period.</td></tr>}</tbody></table></div>;
  const q = `from=${from}&to=${to}`;
  return (
    <Page title="Reports" lede="Revenue counts money actually received, separate from balances still owed and refunds.">
      <form className="afilter"><label>From <input type="date" name="from" defaultValue={from} /></label><label>To <input type="date" name="to" defaultValue={to} /></label><button className="btn btn-dark btn-sm">Update</button></form>
      <div className="astats"><Stat label="Received" value={money(gross)} /><Stat label="Refunded" value={money(refunds)} /><Stat label="Net revenue" value={money(gross - refunds)} /><Stat label="Bookings" value={bks.data?.length ?? 0} hint={[...counts].map(([k, v]) => `${v} ${STATUS[k] ?? k}`).join(" · ")} /></div>
      <div className="agrid"><Card title="By service"><Table rows={byService} head="Service" /></Card><Card title="Studio vs home visits"><Table rows={byKind} head="Type" /></Card></div>
      <Card title="Day by day"><Table rows={byDay} head="Date" /></Card>
      <Card title="Export and backups" action={undefined}>
        <p className="muted">Downloading any file also resets the backup reminder. Keep copies somewhere safe off the platform. CSV files open in Excel.</p>
        <div className="row">{[["bookings", "All bookings"], ["payments", "Payments (this period)"], ["revenue", "Revenue report"], ["customers", "Customers"]].map(([k, l]) => <a key={k} className="btn btn-ghost btn-sm" href={`/admin/export/${k}?${q}`}>{l}</a>)}</div>
      </Card>
    </Page>
  );
}
