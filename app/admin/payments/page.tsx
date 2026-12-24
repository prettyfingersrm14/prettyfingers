import Link from "next/link";
import { requireAdmin, money } from "@/lib/admin";
import { fmtWhen } from "@/lib/time";
import { reconcileAction } from "../actions";
import { Card, Page, Stat } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Payments({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const sp = await searchParams, status = sp.status, { db } = await requireAdmin();
  const { page, size, from, to } = pageOf(sp, 20);
  let pq = db.from("payments").select("*, bookings(reference, guest_name, profiles(full_name))", { count: "exact" }).order("created_at", { ascending: false });
  if (status === "refund") pq = pq.eq("kind", "refund"); else if (status) pq = pq.eq("status", status);
  const [{ data, count }, { data: allRows }] = await Promise.all([pq.range(from, to), db.from("payments").select("kind,amount_kobo,status").limit(10000)]);
  const all = allRows ?? [], rows = data ?? [];
  const sum = (f: (p: any) => boolean) => all.filter(f).reduce((n: number, p: any) => n + p.amount_kobo, 0);
  const tabs = [["", "All"], ["success", "Successful"], ["initiated", "Pending"], ["failed", "Failed"], ["abandoned", "Abandoned"], ["refund", "Refunds"]];
  return (
    <Page title="Payments" lede="Recent transactions. Pending ones can be checked against Paystack to fix any mismatch.">
      <div className="astats"><Stat label="Collected" value={money(sum((p) => p.status === "success" && p.kind !== "refund"))} /><Stat label="Refunded" value={money(sum((p) => p.kind === "refund"))} /><Stat label="Pending" value={all.filter((p: any) => p.status === "initiated").length} hint="not completed" /><Stat label="Failed / abandoned" value={all.filter((p: any) => ["failed", "abandoned"].includes(p.status)).length} /></div>
      <div className="filters">{tabs.map(([v, l]) => <Link key={l} href={`/admin/payments${v ? `?status=${v}` : ""}`} className={(status ?? "") === v ? "on" : ""}>{l}</Link>)}</div>
      <Card><div className="tablewrap"><table className="atable"><thead><tr><th>Date</th><th>Customer</th><th>Booking</th><th>Type</th><th>Amount</th><th>Status</th><th>Method</th><th></th></tr></thead><tbody>
        {rows.map((p: any) => <tr key={p.id}><td>{fmtWhen(p.created_at)}</td><td>{p.bookings?.profiles?.full_name ?? p.bookings?.guest_name ?? "Walk-in"}</td><td><Link href={`/admin/bookings/${p.bookings?.reference}`} className="text-link">{p.bookings?.reference}</Link></td><td>{p.kind}</td><td>{p.kind === "refund" ? "−" : ""}{money(p.amount_kobo)}</td><td>{p.status}</td><td>{p.method}</td><td>{p.status === "initiated" && p.paystack_reference && <form action={reconcileAction}><input type="hidden" name="reference" value={p.paystack_reference} /><button className="btn btn-ghost btn-sm">Check</button></form>}</td></tr>)}
        {!rows.length && <tr><td colSpan={8} className="muted">Nothing here.</td></tr>}
      </tbody></table></div><Pager page={page} size={size} total={count ?? 0} base="/admin/payments" params={{ status }} /></Card>
    </Page>
  );
}
