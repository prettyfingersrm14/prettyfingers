import { headers } from "next/headers";
import Link from "next/link";
import CopyLink from "@/components/account/CopyLink";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { availableOffers } from "@/lib/offers";
import { redirect } from "next/navigation";

export const metadata = { title: "My rewards" };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* eslint-disable @typescript-eslint/no-explicit-any */
export default async function Rewards() {
  const user = await getUser();
  if (!user) redirect("/login?next=/account/rewards");
  const db = createAdmin();
  const { offers, stats } = await availableOffers(db, user.id);
  const s = stats.settings, h = await headers();
  const origin = process.env.NODE_ENV === "production" ? (process.env.NEXT_PUBLIC_SITE_URL ?? `https://${h.get("host")}`) : `http://${h.get("host")}`;
  const { data: friends } = await db.from("profiles").select("id,full_name,created_at").eq("referred_by", user.id).order("created_at", { ascending: false });
  const doneIds = new Set(((await db.from("bookings").select("user_id").in("user_id", (friends ?? []).map((f: any) => f.id).concat(["00000000-0000-0000-0000-000000000000"])).eq("status", "completed")).data ?? []).map((b: any) => b.user_id));
  const into = stats.completed % s.loyalty_visits, stamps = Array.from({ length: s.loyalty_visits }, (_, i) => i < (stats.loyaltyLeft > 0 && into === 0 ? s.loyalty_visits : into));
  return (
    <div className="acct-page">
      <p className="kicker">Rewards</p><h1 className="pf-title">Little thank-yous.</h1>
      {offers.length > 0 && <div className="acard2 glow"><h2>Ready to use</h2><ul className="alist">{offers.map((o) => <li key={o.id} className="arow"><span><b>{o.label}</b></span><span className="badge s-confirmed">{o.percent}% off</span></li>)}</ul><p className="muted">Applied at checkout on your next booking. <Link href="/book" className="text-link">Book now</Link></p></div>}

      {s.loyalty_enabled && <div className="acard2"><h2>Loyalty card</h2><p className="muted">Every {s.loyalty_visits} completed visits earns <b>{s.loyalty_percent}% off</b> your next booking.</p>
        <div className="stamps" aria-label={`${into} of ${s.loyalty_visits} visits`}>{stamps.map((on, i) => <span key={i} className={on ? "on" : ""}>{on ? "✦" : i + 1}</span>)}</div>
        <p className="muted">{stats.loyaltyLeft > 0 ? "You have a reward waiting!" : `${s.loyalty_visits - into} more ${s.loyalty_visits - into === 1 ? "visit" : "visits"} to your next reward.`}</p></div>}

      {s.birthday_enabled && <div className="acard2"><h2>Birthday treat</h2><p className="muted">{stats.birthMonth ? <>Your birthday month is <b>{MONTHS[stats.birthMonth - 1]}</b>. During it, enjoy <b>{s.birthday_percent}% off</b> one booking.</> : <>Add your birthday in <Link href="/account/profile" className="text-link">your profile</Link> to receive a <b>{s.birthday_percent}% off</b> birthday treat.</>}</p></div>}

      {s.referral_enabled && <div className="acard2"><h2>Refer a friend</h2>
        <p className="muted">Share your link. Your friend gets <b>{s.referral_new_percent}% off</b> their first booking, and once they've completed their first visit you get <b>{s.referral_reward_percent}% off</b> your next one.</p>
        <p className="muted">Your code: <b>{stats.code}</b></p>
        <CopyLink url={`${origin}/signup?ref=${stats.code}`} />
        {(friends ?? []).length > 0 && <ul className="alist" style={{ marginTop: "1rem" }}>{friends!.map((f: any) => <li key={f.id} className="arow"><span>{String(f.full_name || "Friend").split(" ")[0]}</span><span className={`badge ${doneIds.has(f.id) ? "s-confirmed" : "s-pending"}`}>{doneIds.has(f.id) ? "First visit done" : "Joined"}</span></li>)}</ul>}</div>}
    </div>
  );
}
