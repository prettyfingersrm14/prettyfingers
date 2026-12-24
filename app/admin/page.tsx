import Link from "next/link";
import { requireAdmin, money, netOf, paidOf, refundedOf } from "@/lib/admin";
import { getSettings, expireStale } from "@/lib/booking-server";
import { toDate, todayLagos, fmtWhen, addDays } from "@/lib/time";
import { bookingAction, followUp, followUpAll } from "./actions";
import { Badge, Card, OpBtn, Page, Stat } from "@/components/admin/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
const SEL = "*, sub_services(name), profiles(full_name,phone), payments(kind,amount_kobo,status)";

export default async function Overview() {
  const { db } = await requireAdmin();
  const settings = await getSettings(db);
  await expireStale(db, settings.hold_minutes);
  const today = todayLagos(), dayStart = toDate(today, "00:00"), dayEnd = new Date(dayStart.getTime() + 864e5);
  const monthStart = toDate(today.slice(0, 7) + "-01", "00:00");
  const [t, aw, outcome, up, mp, ob, st, unf] = await Promise.all([
    db.from("bookings").select(SEL).gte("starts_at", dayStart.toISOString()).lt("starts_at", dayEnd.toISOString()).in("status", ["confirmed", "pending", "awaiting_approval"]).order("starts_at"),
    db.from("bookings").select(SEL).eq("status", "awaiting_approval").order("starts_at"),
    db.from("bookings").select(SEL).eq("status", "confirmed").lt("starts_at", new Date(Date.now() - settings.grace_minutes * 60_000).toISOString()).order("starts_at"),
    db.from("bookings").select("id", { count: "exact", head: true }).eq("status", "confirmed").gte("starts_at", new Date().toISOString()).lt("starts_at", toDate(addDays(today, 7), "00:00").toISOString()),
    db.from("payments").select("kind,amount_kobo,status").gte("created_at", monthStart.toISOString()),
    db.from("bookings").select("total_kobo, payments(kind,amount_kobo,status)").in("status", ["confirmed", "completed"]).limit(1000),
    db.from("business_settings").select("last_export_at").eq("id", 1).maybeSingle(),
    db.from("bookings").select(SEL).eq("status", "expired").is("followed_up_at", null).gte("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).order("created_at", { ascending: false }).limit(30),
  ]);
  const month = netOf(mp.data ?? []);
  const outstanding = (ob.data ?? []).reduce((n: number, b: any) => n + Math.max(0, b.total_kobo - netOf(b.payments)), 0);
  const last = st.data?.last_export_at ? new Date(st.data.last_export_at).getTime() : 0;
  const stale = Date.now() - last > 14 * 86_400_000;

  const Row = ({ b, children }: { b: any; children?: React.ReactNode }) => (
    <li className="arow"><div><Link href={`/admin/bookings/${b.reference}`}><b>{(b.title ?? b.sub_services?.name)}</b></Link><p className="muted">{fmtWhen(b.starts_at)} · {b.profiles?.full_name ?? b.guest_name ?? "Walk-in"} · <a href={`tel:${b.profiles?.phone ?? b.guest_phone ?? b.phone}`}>{b.profiles?.phone ?? b.guest_phone ?? b.phone}</a> · {b.kind === "home" ? "Home" : "Studio"}</p></div><div className="arow-r"><Badge s={b.status} />{children}</div></li>
  );
  return (
    <Page title="Overview" lede="What needs your attention today.">
      {stale && <p className="note"><b>Backup reminder:</b> you haven't exported your data {last ? "in over two weeks" : "yet"}. <Link href="/admin/reports" className="text-link">Download a backup</Link> and keep it somewhere safe off the platform.</p>}
      <div className="astats">
        <Stat label="Today" value={t.data?.length ?? 0} hint="appointments" /><Stat label="Next 7 days" value={up.count ?? 0} hint="confirmed" />
        <Stat label="Collected this month" value={money(month)} hint="net of refunds" /><Stat label="Outstanding" value={money(outstanding)} hint="balances still due" />
      </div>
      {(aw.data?.length ?? 0) > 0 && <Card title="Waiting for your approval"><ul className="alist">{aw.data!.map((b: any) => <Row key={b.id} b={b}><OpBtn action={bookingAction} id={b.id} op="approve" label="Approve" cls="btn-accent" /><OpBtn action={bookingAction} id={b.id} op="decline" label="Decline" /></Row>)}</ul></Card>}
      {(outcome.data?.length ?? 0) > 0 && <Card title="Needs an outcome"><p className="muted">These appointments have passed. Mark what happened so customers can review and your reports stay accurate.</p><ul className="alist">{outcome.data!.map((b: any) => <Row key={b.id} b={b}><OpBtn action={bookingAction} id={b.id} op="complete" label="Completed" cls="btn-accent" /><OpBtn action={bookingAction} id={b.id} op="noshow" label="No-show" /></Row>)}</ul></Card>}
      {(unf.data?.length ?? 0) > 0 && <Card title="Unfinished bookings" action={<form action={followUpAll}><button className="btn btn-ghost btn-sm">Send follow-up to all</button></form>}>
        <p className="muted">These customers started booking but didn't pay in time, so their slot was released. The details are kept here. One click sends them a friendly follow-up email.</p>
        <ul className="alist">{unf.data!.map((b: any) => <li key={b.id} className="arow"><div><Link href={`/admin/bookings/${b.reference}`}><b>{b.title ?? b.sub_services?.name}</b></Link><p className="muted">{fmtWhen(b.starts_at)} · {b.profiles?.full_name ?? b.guest_name ?? "Walk-in"} · <a href={`tel:${b.profiles?.phone ?? b.guest_phone ?? b.phone}`}>{b.profiles?.phone ?? b.guest_phone ?? b.phone}</a></p></div><form action={followUp}><input type="hidden" name="id" value={b.id} /><button className="btn btn-accent btn-sm">Send follow-up</button></form></li>)}</ul>
      </Card>}
      <Card title="Today" action={<Link href="/admin/bookings?view=week" className="text-link">Open calendar</Link>}>
        {t.data?.length ? <ul className="alist">{t.data.map((b: any) => <Row key={b.id} b={b} />)}</ul> : <p className="muted">Nothing booked for today.</p>}
      </Card>
    </Page>
  );
}
