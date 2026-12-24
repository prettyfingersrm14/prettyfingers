import Link from "next/link";
import { requireAdmin, money, netOf } from "@/lib/admin";
import { fmtWhen } from "@/lib/time";
import { Card, Page } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams, q = sp.q ?? "", { db } = await requireAdmin();
  const { page, size, from, to } = pageOf(sp, 15);
  let query = db.from("profiles").select("*, bookings(reference,status,starts_at,total_kobo,payments(kind,amount_kobo,status))", { count: "exact" }).order("created_at", { ascending: false });
  const term = q.replace(/[,()%*]/g, " ").trim();
  if (term) query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  const { data, count } = await query.range(from, to);
  const rows = data ?? [];
  return (
    <Page title="Customers" lede="Everyone with an account, with their history.">
      <form className="afilter"><input name="q" defaultValue={q} placeholder="Search name, email or phone" aria-label="Search" /><button className="btn btn-dark btn-sm">Search</button></form>
      <Card><div className="tablewrap"><table className="atable"><thead><tr><th>Customer</th><th>Contact</th><th>Visits</th><th>Paid</th><th>Owes</th><th>Missed / cancelled</th><th>Last visit</th><th>Offers</th></tr></thead><tbody>
        {rows.map((c: any) => {
          const bs = c.bookings ?? [], done = bs.filter((b: any) => b.status === "completed"), wa = String(c.phone ?? "").replace(/\D/g, "");
          const paid = bs.reduce((n: number, b: any) => n + netOf(b.payments), 0), owes = bs.filter((b: any) => ["confirmed", "completed"].includes(b.status)).reduce((n: number, b: any) => n + Math.max(0, b.total_kobo - netOf(b.payments)), 0);
          const last = done.sort((a: any, b: any) => b.starts_at.localeCompare(a.starts_at))[0];
          return <tr key={c.id}><td><b>{c.full_name}</b><br /><span className="muted">{c.email}</span></td><td><a href={`tel:${c.phone}`}>{c.phone}</a>{wa.length > 7 && <><br /><a href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="text-link">WhatsApp</a></>}</td><td>{done.length}</td><td>{money(paid)}</td><td>{owes ? money(owes) : "–"}</td><td>{bs.filter((b: any) => b.status === "no_show").length} / {bs.filter((b: any) => b.status === "cancelled").length}</td><td>{last ? fmtWhen(last.starts_at) : "–"}</td><td>{c.marketing_consent ? "Yes" : "No"}</td></tr>;
        })}
        {!rows.length && <tr><td colSpan={8} className="muted">No customers yet.</td></tr>}
      </tbody></table></div><Pager page={page} size={size} total={count ?? 0} base="/admin/customers" params={{ q: q || undefined }} /></Card>
      <p className="muted">Only message customers who ticked "offers". Want a mailing list? <Link href="/admin/reports" className="text-link">Export customers</Link>.</p>
    </Page>
  );
}
