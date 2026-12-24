// Africa/Lagos is UTC+1 all year (no daylight saving), so a fixed offset is exact.
export const TZ = "Africa/Lagos";
const OFFSET = "+01:00";
export const toDate = (date: string, time: string) => new Date(`${date}T${time}:00${OFFSET}`);
export const weekdayOf = (date: string) => new Date(`${date}T12:00:00${OFFSET}`).getUTCDay();
export const ymd = (d: Date) => new Date(d.getTime() + 3600_000).toISOString().slice(0, 10);
export const hm = (d: Date) => new Date(d.getTime() + 3600_000).toISOString().slice(11, 16);
export const addDays = (date: string, n: number) => ymd(new Date(toDate(date, "12:00").getTime() + n * 86_400_000));
export const todayLagos = () => ymd(new Date());
export const label12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
export const fmtWhen = (iso: string | Date) =>
  new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
export const fmtDateLong = (date: string) =>
  new Intl.DateTimeFormat("en-NG", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(toDate(date, "12:00"));
