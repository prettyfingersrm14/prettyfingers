import { requireAdmin, money } from "@/lib/admin";
import { fmtWhen } from "@/lib/time";
import { deleteOffline } from "../actions";
import OfflineForm from "@/components/admin/OfflineForm";
import Pager from "@/components/Pager";
import { Card, Page } from "@/components/admin/ui";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Offline({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const { page, size, from, to } = pageOf(sp, 12);
  const [{ data: subs }, { data: rows, count }] = await Promise.all([
    db.from("sub_services").select("id,name,price_kobo,duration_min").eq("active", true).order("name"),
    db.from("bookings").select("id,reference,title,starts_at,total_kobo,guest_name,notes,profiles(full_name), payments(amount_kobo,status,method,kind)", { count: "exact" }).eq("source", "offline").order("starts_at", { ascending: false }).range(from, to),
  ]);
  return (
    <Page title="Offline orders" lede="Add the orders you took outside the website (walk-ins, calls, WhatsApp) at the end of the day. They count in your reports and customer history alongside online bookings.">
      <OfflineForm subs={(subs ?? []).map((s: any) => ({ id: s.id, name: s.name, price: Math.round(s.price_kobo / 100), mins: s.duration_min }))} />
      <Card title="Recorded offline orders"><div className="tablewrap"><table className="atable"><thead><tr><th>Date</th><th>Customer</th><th>Services</th><th>Total</th><th>Received</th><th></th></tr></thead><tbody>
        {(rows ?? []).map((b: any) => <tr key={b.id}><td>{fmtWhen(b.starts_at)}</td><td>{b.profiles?.full_name ?? b.guest_name}</td><td>{b.title}{b.notes ? <><br /><span className="muted">{b.notes}</span></> : null}</td><td>{money(b.total_kobo)}</td><td>{money((b.payments ?? []).filter((p: any) => p.status === "success").reduce((n: number, p: any) => n + p.amount_kobo, 0))} <span className="muted">{(b.payments ?? [])[0]?.method ?? ""}</span></td><td><form action={deleteOffline}><input type="hidden" name="id" value={b.id} /><button className="btn btn-ghost btn-sm">Delete</button></form></td></tr>)}
        {!(rows ?? []).length && <tr><td colSpan={6} className="muted">No offline orders yet.</td></tr>}
      </tbody></table></div><Pager page={page} size={size} total={count ?? 0} base="/admin/offline" /></Card>
    </Page>
  );
}
