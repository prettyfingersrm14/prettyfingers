import Link from "next/link";
import ApptCard from "@/components/account/ApptCard";
import Pager from "@/components/Pager";
import { loadAccount } from "@/lib/account-data";
import { pageOf } from "@/lib/paginate";

export const metadata = { title: "My appointments" };

export default async function Appointments({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams, { upcoming, past, settings, openWeekdays } = await loadAccount();
  const { page, size, from } = pageOf(sp, 5);
  const props = { windowHours: settings.change_window_hours, repairHours: settings.repair_window_hours, openWeekdays, days: settings.max_advance_days };
  return (
    <div className="acct-page">
      <p className="kicker">Appointments</p><h1 className="pf-title">Your appointments.</h1>
      <h2 className="acct-h">Upcoming</h2>
      {upcoming.length ? upcoming.map((b) => <ApptCard key={b.id} b={b} {...props} />) : <p className="muted">Nothing upcoming. <Link href="/book" className="text-link">Reserve your time</Link></p>}
      <h2 className="acct-h">History</h2>
      {past.length ? <>{past.slice(from, from + size).map((b) => <ApptCard key={b.id} b={b} {...props} />)}<Pager page={page} size={size} total={past.length} base="/account/appointments" /></> : <p className="muted">Your past appointments will appear here.</p>}
    </div>
  );
}
