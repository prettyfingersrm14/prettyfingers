import Link from "next/link";
import ApptCard from "@/components/account/ApptCard";
import { loadAccount } from "@/lib/account-data";
import { createClient } from "@/lib/supabase/server";
import { addDays, todayLagos, ymd } from "@/lib/time";
import { ensureProfile } from "@/lib/profile";

export default async function Overview() {
  const { user, upcoming, past, settings, openWeekdays } = await loadAccount();
  const p = await ensureProfile(user);
  const { count: reviewCount } = await (await createClient()).from("reviews").select("id", { count: "exact", head: true });
  const next = upcoming[0], today = todayLagos();
  const when = next ? (ymd(new Date(next.starts_at)) === today ? "Today" : ymd(new Date(next.starts_at)) === addDays(today, 1) ? "Tomorrow" : null) : null;
  const done = past.filter((b) => b.status === "completed").length;
  return (
    <div className="acct-page">
      <p className="kicker">Overview</p>
      <h1 className="pf-title">Hello, {String(p.full_name || "there").split(" ")[0]}.</h1>
      <div className="acct-stats">
        <div><b>{upcoming.length}</b><span>upcoming</span></div><div><b>{done}</b><span>visits so far</span></div><div><b>{reviewCount ?? 0}</b><span>reviews shared</span></div>
      </div>
      <h2 className="acct-h">{next ? (when ? `${when}'s appointment` : "Your next appointment") : "Nothing booked yet"}</h2>
      {next ? <ApptCard b={next} windowHours={settings.change_window_hours} repairHours={settings.repair_window_hours} openWeekdays={openWeekdays} days={settings.max_advance_days} />
        : <div className="acard2"><p className="muted">When you're ready, we'll find you a time that suits your week.</p><div className="row"><Link href="/book" className="btn btn-dark">Book an appointment</Link></div></div>}
      <div className="acct-cta">
        <Link href="/book" className="cta-card"><b>Book another</b><span>Treatments for you, or for you and a friend.</span></Link>
        <Link href="/account/reviews" className="cta-card"><b>Share a review</b><span>Tell others how your visit felt.</span></Link>
        <Link href="/account/appointments" className="cta-card"><b>All appointments</b><span>History, changes and payments.</span></Link>
      </div>
    </div>
  );
}
