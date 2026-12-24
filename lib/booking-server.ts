import type { SupabaseClient } from "@supabase/supabase-js";
import { computeSlots } from "./availability";
import { toDate, weekdayOf } from "./time";

export interface Settings {
  slot_interval_min: number; min_notice_hours: number; max_advance_days: number; grace_minutes: number;
  change_window_hours: number; travel_buffer_min: number; salon_open: boolean; home_open: boolean;
  home_requires_approval: boolean; late_change_fee_percent: number; hold_minutes: number;
  birthday_enabled: boolean; birthday_percent: number; loyalty_enabled: boolean; loyalty_visits: number; loyalty_percent: number;
  referral_enabled: boolean; referral_new_percent: number; referral_reward_percent: number;
  late_change_rule: "new_deposit" | "percent_fee"; late_arrival_fee_kobo: number; design_change_min_kobo: number; design_change_max_kobo: number;
  repair_window_hours: number; deposit_non_refundable: boolean; default_deposit_percent: number; policy_notes: string | null;
}
export const DEFAULT_SETTINGS: Settings = { slot_interval_min: 30, min_notice_hours: 3, max_advance_days: 45, grace_minutes: 15, change_window_hours: 24, travel_buffer_min: 30, salon_open: true, home_open: true, home_requires_approval: false, late_change_fee_percent: 10, hold_minutes: 15,
  birthday_enabled: true, birthday_percent: 15, loyalty_enabled: true, loyalty_visits: 5, loyalty_percent: 20, referral_enabled: true, referral_new_percent: 10, referral_reward_percent: 15,
  late_change_rule: "new_deposit", late_arrival_fee_kobo: 300000, design_change_min_kobo: 50000, design_change_max_kobo: 200000,
  repair_window_hours: 72, deposit_non_refundable: true, default_deposit_percent: 30, policy_notes: null };

export async function getSettings(db: SupabaseClient): Promise<Settings> {
  const { data } = await db.from("business_settings").select("*").eq("id", 1).maybeSingle();
  return { ...DEFAULT_SETTINGS, ...(data ?? {}) };
}

/** Unpaid holds older than 30 minutes release their slot. */
export const expireStale = (db: SupabaseClient, holdMinutes = 15) =>
  db.from("bookings").update({ status: "expired" }).eq("status", "pending")
    .or(`and(hold_until.is.null,created_at.lt.${new Date(Date.now() - holdMinutes * 60_000).toISOString()}),hold_until.lt.${new Date().toISOString()}`);

export const spanOf = (sub: { duration_min: number; buffer_min: number; kind: string }, s: Settings) =>
  sub.duration_min + sub.buffer_min + (sub.kind === "home" ? s.travel_buffer_min : 0);

export async function slotsFor(db: SupabaseClient, sub: { duration_min: number; buffer_min: number; kind: string }, date: string, excludeId?: string) {
  const settings = await getSettings(db);
  await expireStale(db, settings.hold_minutes);
  const dayStart = toDate(date, "00:00"), dayEnd = new Date(dayStart.getTime() + 86_400_000);
  const [hours, blackout, busy, blocks] = await Promise.all([
    db.from("working_hours").select("*").eq("weekday", weekdayOf(date)).maybeSingle(),
    db.from("blackout_dates").select("date").eq("date", date).maybeSingle(),
    db.from("bookings").select("id,starts_at,ends_at").in("status", ["pending", "awaiting_approval", "confirmed"]).lt("starts_at", dayEnd.toISOString()).gt("ends_at", dayStart.toISOString()),
    db.from("time_blocks").select("*").eq("active", true).or(`date.eq.${date},kind.eq.daily`),
  ]);
  const wd = weekdayOf(date);
  const blocked = (blocks.data ?? []).filter((b: { kind: string; date: string | null; weekdays: number[] | null }) => (b.kind === "once" ? b.date === date : !b.weekdays?.length || b.weekdays.includes(wd)))
    .map((b: { start_time: string; end_time: string }) => ({ start: toDate(date, b.start_time.slice(0, 5)), end: toDate(date, b.end_time.slice(0, 5)) }));
  const span = spanOf(sub, settings);
  const slots = computeSlots({
    date, hours: hours.data, blackout: !!blackout.data, durationMin: sub.duration_min, spanMin: span, intervalMin: settings.slot_interval_min,
    busy: [...(busy.data ?? []).filter((b: { id: string }) => b.id !== excludeId).map((b: { starts_at: string; ends_at: string }) => ({ start: new Date(b.starts_at), end: new Date(b.ends_at) })), ...blocked],
    now: new Date(), minNoticeHours: settings.min_notice_hours, maxAdvanceDays: settings.max_advance_days,
  });
  return { slots, span, settings };
}

export async function findPromo(db: SupabaseClient, code: string, subIds: string[]) {
  const { data } = await db.from("promotions").select("*").eq("code", code.trim().toUpperCase()).eq("active", true).maybeSingle();
  if (!data) return null;
  const now = Date.now();
  if (data.starts_at && new Date(data.starts_at).getTime() > now) return null;
  if (data.expires_at && new Date(data.expires_at).getTime() < now) return null;
  if (data.usage_limit != null && data.used_count >= data.usage_limit) return null;
  const eligible: string[] | null = data.sub_service_ids?.length ? subIds.filter((i) => data.sub_service_ids.includes(i)) : null;
  if (eligible && !eligible.length) return null;
  return { ...(data as { id: string; code: string; percent_off: number | null; amount_off_kobo: number | null; used_count: number }), eligible };
}
