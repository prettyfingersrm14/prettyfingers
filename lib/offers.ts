import type { SupabaseClient } from "@supabase/supabase-js";
import { getSettings } from "./booking-server";
import { ymd } from "./time";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type OfferId = "birthday" | "loyalty" | "referral_welcome" | "referral_reward";
export interface Offer { id: OfferId; label: string; percent: number }

export const loyaltyEarned = (completed: number, every: number) => (every > 0 ? Math.floor(completed / every) : 0);
export const lagosMonth = (d = new Date()) => Number(ymd(d).slice(5, 7));
const LIVE = ["pending", "awaiting_approval", "confirmed", "completed"];

/** Everything a customer could use on their next booking. Computed on the server and re-checked when the booking is made. */
export async function availableOffers(db: SupabaseClient, userId: string): Promise<{ offers: Offer[]; stats: any }> {
  const s = await getSettings(db);
  const { data: p } = await db.from("profiles").select("birth_month,referred_by,referral_code").eq("id", userId).maybeSingle();
  const year = new Date().getFullYear();
  const [{ count: completed }, { data: used }, { data: referred }] = await Promise.all([
    db.from("bookings").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "completed"),
    db.from("bookings").select("offer,created_at").eq("user_id", userId).in("status", LIVE).not("offer", "is", null),
    db.from("profiles").select("id").eq("referred_by", userId),
  ]);
  const usedBy = (o: string, sinceYear?: number) => (used ?? []).filter((u: any) => u.offer === o && (!sinceYear || new Date(u.created_at).getFullYear() === sinceYear)).length;

  let successfulReferrals = 0;
  const ids = (referred ?? []).map((r: any) => r.id);
  if (ids.length) { const { data } = await db.from("bookings").select("user_id").in("user_id", ids).eq("status", "completed"); successfulReferrals = new Set((data ?? []).map((d: any) => d.user_id)).size; }

  const offers: Offer[] = [];
  if (s.birthday_enabled && p?.birth_month === lagosMonth() && usedBy("birthday", year) === 0) offers.push({ id: "birthday", label: "Birthday treat", percent: s.birthday_percent });
  const loyaltyLeft = s.loyalty_enabled ? loyaltyEarned(completed ?? 0, s.loyalty_visits) - usedBy("loyalty") : 0;
  if (loyaltyLeft > 0) offers.push({ id: "loyalty", label: "Loyalty reward", percent: s.loyalty_percent });
  if (s.referral_enabled && p?.referred_by && usedBy("referral_welcome") === 0 && (completed ?? 0) === 0) offers.push({ id: "referral_welcome", label: "Welcome gift from your friend's invitation", percent: s.referral_new_percent });
  const refLeft = s.referral_enabled ? successfulReferrals - usedBy("referral_reward") : 0;
  if (refLeft > 0) offers.push({ id: "referral_reward", label: "Thank-you for referring a friend", percent: s.referral_reward_percent });
  offers.sort((a, b) => b.percent - a.percent);
  return { offers, stats: { completed: completed ?? 0, every: s.loyalty_visits, loyaltyLeft: Math.max(0, loyaltyLeft), referrals: ids.length, successfulReferrals, refLeft: Math.max(0, refLeft), code: p?.referral_code ?? "", birthMonth: p?.birth_month ?? null, settings: s } };
}
