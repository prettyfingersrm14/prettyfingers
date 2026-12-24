import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/booking-server";
import { saveHours, addBlackout, removeBlackout, saveSettings, addBlock, removeBlock, savePolicy } from "../actions";
import Link from "next/link";
import { Card, Page } from "@/components/admin/ui";

/* eslint-disable @typescript-eslint/no-explicit-any */
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function Availability() {
  const { db } = await requireAdmin();
  const [{ data: hours }, { data: off }, s, { data: blocks }] = await Promise.all([db.from("working_hours").select("*").order("weekday"), db.from("blackout_dates").select("*").gte("date", new Date().toISOString().slice(0, 10)).order("date"), getSettings(db), db.from("time_blocks").select("*").order("created_at", { ascending: false })]);
  const h = (d: number) => hours?.find((x: any) => x.weekday === d);
  return (
    <Page title="Hours & settings" lede="These rules decide which times customers can book.">
      <Card title="Weekly opening hours">
        <form action={saveHours} className="hours">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <div key={d} className="hrow"><label className="check"><input type="checkbox" name={`open_${d}`} defaultChecked={h(d)?.is_open ?? false} /> <b>{DAYS[d]}</b></label><input type="time" name={`from_${d}`} defaultValue={(h(d)?.open ?? "09:00").slice(0, 5)} aria-label={`${DAYS[d]} opens`} /><span>to</span><input type="time" name={`to_${d}`} defaultValue={(h(d)?.close ?? "18:00").slice(0, 5)} aria-label={`${DAYS[d]} closes`} /></div>
          ))}
          <button className="btn btn-dark btn-sm">Save hours</button>
        </form>
      </Card>
      <Card title="Days off and holidays">
        <form action={addBlackout} className="arow-form"><label className="fld"><span>Date</span><input type="date" name="date" required /></label><label className="fld"><span>Reason (optional)</span><input name="reason" /></label><button className="btn btn-dark btn-sm">Block this day</button></form>
        <ul className="alist">{(off ?? []).map((o: any) => <li key={o.date} className="arow"><span>{o.date} {o.reason && <span className="muted">· {o.reason}</span>}</span><form action={removeBlackout}><input type="hidden" name="date" value={o.date} /><button className="btn btn-ghost btn-sm">Remove</button></form></li>)}{!off?.length && <li className="muted">No days blocked.</li>}</ul>
      </Card>
      <Card title="Blocked time (lunch, personal appointments)">
        <p className="muted">Customers can't book these times. A daily block repeats on the days you choose; a one-off block is for a single date.</p>
        <form action={addBlock} className="aform">
          <label className="fld"><span>Repeats</span><select name="kind" defaultValue="daily"><option value="daily">Every day (e.g. lunch)</option><option value="once">One date only</option></select></label>
          <label className="fld"><span>Date (one-off only)</span><input type="date" name="date" /></label>
          <label className="fld"><span>From</span><input type="time" name="from" defaultValue="13:00" required /></label>
          <label className="fld"><span>To</span><input type="time" name="to" defaultValue="14:00" required /></label>
          <label className="fld wide"><span>Reason (only you see this)</span><input name="reason" placeholder="Lunch, school run, personal appointment…" /></label>
          <fieldset className="checks wide"><legend>Daily blocks apply on (leave all unticked for every day)</legend>{[[1, "Mon"], [2, "Tue"], [3, "Wed"], [4, "Thu"], [5, "Fri"], [6, "Sat"], [0, "Sun"]].map(([d, l]) => <label key={d}><input type="checkbox" name="weekdays" value={d} /> {l}</label>)}</fieldset>
          <div className="row wide"><button className="btn btn-dark btn-sm">Block this time</button></div>
        </form>
        <ul className="alist">{(blocks ?? []).map((b: any) => <li key={b.id} className="arow"><span><b>{b.reason || "Blocked"}</b> · {b.start_time.slice(0, 5)}–{b.end_time.slice(0, 5)} · <span className="muted">{b.kind === "once" ? b.date : b.weekdays?.length ? b.weekdays.map((d: number) => DAYS[d].slice(0, 3)).join(", ") : "every day"}</span></span><form action={removeBlock}><input type="hidden" name="id" value={b.id} /><button className="btn btn-ghost btn-sm">Remove</button></form></li>)}{!(blocks ?? []).length && <li className="muted">Nothing blocked.</li>}</ul>
      </Card>
      <Card title="Booking rules">
        <form action={saveSettings} className="aform">
          <label className="fld"><span>Time between start times (min)</span><input name="slot_interval_min" type="number" min="5" defaultValue={s.slot_interval_min} /></label>
          <label className="fld"><span>Minimum notice (hours)</span><input name="min_notice_hours" type="number" min="0" defaultValue={s.min_notice_hours} /></label>
          <label className="fld"><span>Book up to (days ahead)</span><input name="max_advance_days" type="number" min="1" defaultValue={s.max_advance_days} /></label>
          <label className="fld"><span>Grace period for lateness (min)</span><input name="grace_minutes" type="number" min="0" defaultValue={s.grace_minutes} /></label>
          <label className="fld"><span>Free changes up to (hours before)</span><input name="change_window_hours" type="number" min="0" defaultValue={s.change_window_hours} /></label>
          <label className="fld"><span>Travel buffer for home visits (min)</span><input name="travel_buffer_min" type="number" min="0" defaultValue={s.travel_buffer_min} /></label>
          <label className="fld"><span>Hold an unpaid slot for (minutes)</span><input name="hold_minutes" type="number" min="5" max="60" defaultValue={s.hold_minutes} /></label>
          <label className="fld"><span>Late-change fee (% of services booked)</span><input name="late_change_fee_percent" type="number" min="0" max="100" defaultValue={s.late_change_fee_percent} /></label>
          <fieldset className="checks wide"><legend>Home visits</legend><label><input type="checkbox" name="home_requires_approval" defaultChecked={s.home_requires_approval} /> Approve every home visit myself (otherwise only areas marked "needs approval")</label></fieldset>
          <fieldset className="checks wide"><legend>Accepting bookings</legend><label><input type="checkbox" name="salon_open" defaultChecked={s.salon_open} /> Studio appointments</label><label><input type="checkbox" name="home_open" defaultChecked={s.home_open} /> Home visits</label></fieldset>
          <div className="row wide"><button className="btn btn-dark btn-sm">Save rules</button></div>
        </form>
      </Card>
      <Card title="Booking policy values">
        <p className="muted">These numbers drive the booking flow, the cancel/reschedule rules and the public Booking policy page.</p>
        <form action={savePolicy} className="aform">
          <label className="fld"><span>Default deposit (%)</span><input name="default_deposit_percent" type="number" min="1" max="100" defaultValue={s.default_deposit_percent} /></label>
          <label className="fld"><span>Late arrival fee (₦)</span><input name="late_arrival_fee" type="number" min="0" defaultValue={Math.round(s.late_arrival_fee_kobo / 100)} /></label>
          <label className="fld"><span>Design change fee, from (₦)</span><input name="design_change_min" type="number" min="0" defaultValue={Math.round(s.design_change_min_kobo / 100)} /></label>
          <label className="fld"><span>Design change fee, up to (₦)</span><input name="design_change_max" type="number" min="0" defaultValue={Math.round(s.design_change_max_kobo / 100)} /></label>
          <label className="fld"><span>Free repair window (hours)</span><input name="repair_window_hours" type="number" min="0" defaultValue={s.repair_window_hours} /></label>
          <label className="fld"><span>Late rescheduling rule</span><select name="late_change_rule" defaultValue={s.late_change_rule}><option value="new_deposit">Deposit forfeited, new deposit needed</option><option value="percent_fee">Charge a percentage fee instead</option></select></label>
          <label className="check"><input type="checkbox" name="deposit_non_refundable" defaultChecked={s.deposit_non_refundable} /> Deposits are non-refundable</label>
          <label className="fld wide"><span>Additional policy notes (shown at the end of the policy page)</span><textarea name="policy_notes" rows={3} defaultValue={s.policy_notes ?? ""} /></label>
          <div className="row wide"><button className="btn btn-dark btn-sm">Save policy values</button></div>
        </form>
      </Card>
      <p className="muted">Contact details, social links and the About page text live in <Link href="/admin/content" className="text-link">Website content</Link>.</p>
    </Page>
  );
}
