import { hm, toDate } from "./time";

export interface Hours { open: string; close: string; is_open: boolean }

/** Pure slot generator: easy to test, used by the availability API and booking creation. */
export function computeSlots(p: {
  date: string; hours: Hours | null; blackout: boolean; durationMin: number; spanMin: number; intervalMin: number;
  busy: { start: Date; end: Date }[]; now: Date; minNoticeHours: number; maxAdvanceDays: number;
}): string[] {
  if (!p.hours || !p.hours.is_open || p.blackout) return [];
  const open = toDate(p.date, p.hours.open.slice(0, 5)), close = toDate(p.date, p.hours.close.slice(0, 5));
  const earliest = p.now.getTime() + p.minNoticeHours * 3600_000, latest = p.now.getTime() + p.maxAdvanceDays * 86_400_000;
  const out: string[] = [];
  for (let t = open.getTime(); t + p.durationMin * 60_000 <= close.getTime(); t += p.intervalMin * 60_000) {
    if (t < earliest || t > latest) continue;
    const end = t + p.spanMin * 60_000;
    if (p.busy.some((b) => t < b.end.getTime() && end > b.start.getTime())) continue;
    out.push(hm(new Date(t)));
  }
  return out;
}
