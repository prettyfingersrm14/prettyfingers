"use client";
import { useEffect, useMemo, useState } from "react";
import { addDays, label12, todayLagos, weekdayOf } from "@/lib/time";

/** `query` is either `items=id:qty,id:qty` (new booking) or `exclude=PF-XXXX` (rescheduling an existing booking). */
export default function SlotPicker({ query, openWeekdays, days, date, time, onChange }: {
  query: string; openWeekdays: number[]; days: number; date: string; time: string; onChange: (date: string, time: string) => void;
}) {
  const dates = useMemo(() => { const t = todayLagos(); return Array.from({ length: Math.min(days, 60) }, (_, i) => addDays(t, i)); }, [days]);
  const [slots, setSlots] = useState<string[] | null>(null);
  const today = todayLagos(), max = addDays(today, Math.max(1, days) - 1);
  const closed = !!date && !openWeekdays.includes(weekdayOf(date));
  useEffect(() => { if (date) document.getElementById(`d-${date}`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); }, [date]);

  useEffect(() => {
    if (!date || closed) return;
    let off = false;
    setSlots(null);
    fetch(`/api/availability?${query}&date=${date}`).then((r) => r.json()).then((j) => !off && setSlots(j.slots ?? [])).catch(() => !off && setSlots([]));
    return () => { off = true; };
  }, [query, date, closed]);

  const dayLabel = (d: string) => new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", weekday: "short", day: "numeric", month: "short" }).format(new Date(`${d}T12:00:00+01:00`)).split(" ");
  return (
    <div className="slotpick">
      <label className="datein"><span>Know your date? Type or pick it</span>
        <input type="date" min={today} max={max} value={date} onChange={(e) => { const v = e.target.value; if (v && v >= today && v <= max) onChange(v, ""); }} /></label>
      <div className="dates" role="listbox" aria-label="Choose a date">
        {dates.map((d) => {
          const open = openWeekdays.includes(weekdayOf(d)), [wd, a, b] = dayLabel(d);
          return (
            <button type="button" id={`d-${d}`} key={d} role="option" aria-selected={d === date} disabled={!open} className={d === date ? "on" : ""} onClick={() => onChange(d, "")}>
              <small>{wd.replace(",", "")}</small><b>{isNaN(+a) ? b : a}</b><small>{isNaN(+a) ? a : b}</small>
            </button>
          );
        })}
      </div>
      <div className="slots" aria-live="polite">
        {!date ? <p className="muted">Pick a date to see the times that are free.</p>
          : closed ? <p className="muted">We're closed on that day. Please choose another date.</p>
          : slots === null ? <p className="muted">Checking the calendar…</p>
          : slots.length === 0 ? <p className="muted">No free times on this day for an appointment this long. Please try another date.</p>
          : slots.map((s) => <button type="button" key={s} className={s === time ? "on" : ""} onClick={() => onChange(date, s)}>{label12(s)}</button>)}
      </div>
    </div>
  );
}
