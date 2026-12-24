import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/booking-server";
import { saveRewards } from "../actions";
import { Card, Page } from "@/components/admin/ui";
import Pager from "@/components/Pager";
import { pageOf } from "@/lib/paginate";

/* eslint-disable @typescript-eslint/no-explicit-any */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default async function Rewards({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { db } = await requireAdmin();
  const s = await getSettings(db);
  const { page, size, from, to } = pageOf(sp, 12);
  const { data: people, count } = await db.from("profiles").select("id,full_name,email,birth_month,birth_day,referral_code, bookings(status,offer)", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);
  const ids = (people ?? []).map((p: any) => p.id);
  const { data: referred } = await db.from("profiles").select("referred_by").in("referred_by", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const refCount = new Map<string, number>(); (referred ?? []).forEach((r: any) => refCount.set(r.referred_by, (refCount.get(r.referred_by) ?? 0) + 1));
  return (
    <Page title="Rewards" lede="Birthday treats, the loyalty card and referrals. Offers apply to the service price (not travel) and never stack with each other or with promo codes.">
      <form action={saveRewards} className="aform">
        <Card title="Birthday treat">
          <div className="aform"><label className="check"><input type="checkbox" name="birthday_enabled" defaultChecked={s.birthday_enabled} /> On</label>
            <label className="fld"><span>Percent off</span><input name="birthday_percent" type="number" min="0" max="100" defaultValue={s.birthday_percent} /></label></div>
          <p className="muted">Valid for one booking during the customer's birthday month, once a year. They get a birthday email at the start of the month.</p>
        </Card>
        <Card title="Loyalty card">
          <div className="aform"><label className="check"><input type="checkbox" name="loyalty_enabled" defaultChecked={s.loyalty_enabled} /> On</label>
            <label className="fld"><span>Completed visits for a reward</span><input name="loyalty_visits" type="number" min="1" defaultValue={s.loyalty_visits} /></label>
            <label className="fld"><span>Reward: percent off next booking</span><input name="loyalty_percent" type="number" min="0" max="100" defaultValue={s.loyalty_percent} /></label></div>
        </Card>
        <Card title="Referrals">
          <div className="aform"><label className="check"><input type="checkbox" name="referral_enabled" defaultChecked={s.referral_enabled} /> On</label>
            <label className="fld"><span>New customer: percent off first booking</span><input name="referral_new_percent" type="number" min="0" max="100" defaultValue={s.referral_new_percent} /></label>
            <label className="fld"><span>Referrer: percent off next booking</span><input name="referral_reward_percent" type="number" min="0" max="100" defaultValue={s.referral_reward_percent} /></label></div>
          <p className="muted">The referrer's reward is unlocked when their friend completes a first visit. Mark appointments completed so rewards are issued.</p>
        </Card>
        <div className="row wide"><button className="btn btn-dark">Save rewards settings</button></div>
      </form>
      <Card title="Customers and their rewards"><div className="tablewrap"><table className="atable"><thead><tr><th>Customer</th><th>Birthday</th><th>Completed visits</th><th>Friends referred</th><th>Offers used</th><th>Code</th></tr></thead><tbody>
        {(people ?? []).map((p: any) => <tr key={p.id}><td><b>{p.full_name}</b><br /><span className="muted">{p.email}</span></td><td>{p.birth_month ? `${p.birth_day} ${MONTHS[p.birth_month - 1]}` : "–"}</td><td>{(p.bookings ?? []).filter((b: any) => b.status === "completed").length}</td><td>{refCount.get(p.id) ?? 0}</td><td>{(p.bookings ?? []).filter((b: any) => b.offer && ["confirmed", "completed", "pending"].includes(b.status)).length}</td><td>{p.referral_code}</td></tr>)}
        {!(people ?? []).length && <tr><td colSpan={6} className="muted">No customers yet.</td></tr>}
      </tbody></table></div><Pager page={page} size={size} total={count ?? 0} base="/admin/rewards" /></Card>
    </Page>
  );
}
