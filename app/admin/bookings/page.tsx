import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { addDays, fmtWhen, hm, todayLagos, toDate, weekdayOf, ymd } from "@/lib/time";
import { Badge, Card, Page, STATUS } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SEL = "reference,status,kind,source,starts_at,total_kobo,phone,title,guest_name,guest_phone, sub_services(name), profiles(full_name,phone)";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default async function Bookings({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const view = sp.view === "week" || sp.view === "month" ? sp.view : "list";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(sp.date ?? "") ? sp.date! : todayLagos();
  const tabs = (["list", "week", "month"] as const).map((v) => <Link key={v} href={`/admin/bookings?view=${v}&date=${date}`} className={view === v ? "on" : ""}>{v === "list" ? "List" : v === "week" ? "Week" : "Month"}</Link>);

  if (view === "list") {
    const { page, size, from, to } = pageOf(sp, 20);
    let q = db.from("bookings").select(SEL, { count: "exact" }).order("starts_at", { ascending: false });
    if (sp.status) q = q.eq("status", sp.status);
    if (sp.source === "offline") q = q.eq("source", "offline");
    const term = (sp.q ?? "").replace(/[,()%*]/g, " ").trim();
    if (term) {
      const { data: ps } = await db.from("profiles").select("id").or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`).limit(50);
      const ids = (ps ?? []).map((p: any) => p.id);
      q = q.or(`reference.ilike.%${term}%,title.ilike.%${term}%,guest_name.ilike.%${term}%${ids.length ? `,user_id.in.(${ids.join(",")})` : ""}`);
    }
    const { data, count } = await q.range(from, to);
    const rows = data ?? [];
    return (
      <Page title="Bookings">
        <div className="filters">{tabs}</div>
        <form className="afilter"><input name="q" defaultValue={sp.q} placeholder="Search name, reference or service" aria-label="Search" /><select name="status" defaultValue={sp.status ?? ""} aria-label="Status"><option value="">All statuses</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><select name="source" defaultValue={sp.source ?? ""} aria-label="Source"><option value="">Online and offline</option><option value="offline">Offline records only</option></select><button className="btn btn-dark btn-sm">Filter</button></form>
        <Card><div className="tablewrap"><table className="atable"><thead><tr><th>When</th><th>Customer</th><th>Service</th><th>Where</th><th>Total</th><th>Status</th><th>Ref</th></tr></thead><tbody>
          {rows.map((b: any) => <tr key={b.reference}><td>{fmtWhen(b.starts_at)}</td><td>{b.profiles?.full_name ?? b.guest_name ?? "Walk-in"}{b.source === "offline" && <span className="badge s-pending" style={{ marginLeft: ".4rem" }}>Offline</span>}<br /><a href={`tel:${b.profiles?.phone ?? b.guest_phone ?? b.phone}`} className="muted">{b.profiles?.phone ?? b.guest_phone ?? b.phone}</a></td><td>{b.title ?? b.sub_services?.name}</td><td>{b.source === "offline" ? "Offline" : b.kind === "home" ? "Home" : "Studio"}</td><td>₦{Math.round(b.total_kobo / 100).toLocaleString("en-NG")}</td><td><Badge s={b.status} /></td><td><Link href={`/admin/bookings/${b.reference}`} className="text-link">{b.reference}</Link></td></tr>)}
          {!rows.length && <tr><td colSpan={7} className="muted">No bookings match.</td></tr>}
        </tbody></table></div><Pager page={page} size={size} total={count ?? 0} base="/admin/bookings" params={{ view: "list", q: sp.q, status: sp.status, source: sp.source }} /></Card>
      </Page>
    );
  }

  // calendar range
  const monday = addDays(date, -((weekdayOf(date) + 6) % 7));
  const first = date.slice(0, 7) + "-01", lead = (weekdayOf(first) + 6) % 7;
  const gridStart = view === "week" ? monday : addDays(first, -lead);
  const span = view === "week" ? 7 : 42;
  const { data } = await db.from("bookings").select(SEL).in("status", ["pending", "awaiting_approval", "confirmed", "completed", "no_show"]).gte("starts_at", toDate(gridStart, "00:00").toISOString()).lt("starts_at", toDate(addDays(gridStart, span), "00:00").toISOString()).order("starts_at");
  const { data: tb } = await db.from("time_blocks").select("*").eq("active", true);
  const blocksFor = (d: string) => (tb ?? []).filter((x: any) => (x.kind === "once" ? x.date === d : !x.weekdays?.length || x.weekdays.includes(weekdayOf(d)))).map((x: any) => `${x.reason || "Blocked"} ${x.start_time.slice(0, 5)}–${x.end_time.slice(0, 5)}`);
  const byDay = new Map<string, any[]>();
  (data ?? []).forEach((b: any) => { const k = ymd(new Date(b.starts_at)); byDay.set(k, [...(byDay.get(k) ?? []), b]); });
  const prev = view === "week" ? addDays(date, -7) : addDays(first, -1), next = view === "week" ? addDays(date, 7) : addDays(first, 32);
  const title = view === "week" ? `Week of ${new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "short" }).format(toDate(monday, "12:00"))}` : new Intl.DateTimeFormat("en-NG", { month: "long", year: "numeric" }).format(toDate(first, "12:00"));
  const today = todayLagos();
  return (
    <Page title="Bookings">
      <div className="filters">{tabs}<span className="count"><Link href={`/admin/bookings?view=${view}&date=${prev}`}>←</Link> &nbsp;<b>{title}</b>&nbsp; <Link href={`/admin/bookings?view=${view}&date=${next}`}>→</Link> &nbsp;<Link href={`/admin/bookings?view=${view}&date=${today}`} className="text-link">Today</Link></span></div>
      <div className={`cal cal-${view}`}>
        {view === "month" && DAYS.map((d) => <div key={d} className="cal-h">{d}</div>)}
        {Array.from({ length: span }, (_, i) => addDays(gridStart, i)).map((d) => {
          const list = byDay.get(d) ?? [], inMonth = d.slice(0, 7) === first.slice(0, 7);
          return (
            <div key={d} className={`cal-d ${d === today ? "today" : ""} ${view === "month" && !inMonth ? "dim" : ""}`}>
              <Link href={`/admin/bookings?view=week&date=${d}`} className="cal-n">{view === "week" ? `${DAYS[(weekdayOf(d) + 6) % 7]} ${d.slice(8)}` : Number(d.slice(8))}</Link>
              {view === "week" && blocksFor(d).map((t: string) => <span key={t} className="chipb blk">{t}</span>)}
              {view === "week" ? list.map((b: any) => <Link key={b.reference} href={`/admin/bookings/${b.reference}`} className={`chipb s-${b.status}`}><b>{hm(new Date(b.starts_at))}</b> {(b.title ?? b.sub_services?.name)}<small>{b.profiles?.full_name ?? b.guest_name ?? "Walk-in"} · {b.kind === "home" ? "Home" : "Studio"}</small></Link>)
                : list.length > 0 && <Link href={`/admin/bookings?view=week&date=${d}`} className="cal-count">{list.length}</Link>}
            </div>
          );
        })}
      </div>
    </Page>
  );
}
