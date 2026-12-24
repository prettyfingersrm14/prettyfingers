import type { User } from "@supabase/supabase-js";
import { createAdmin } from "./supabase/admin";

/** Makes sure the customer has a profile row, filled from their sign-up details. Self-heals accounts created before the profile trigger existed. */
export async function ensureProfile(user: User) {
  const db = createAdmin();
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name = String(meta.full_name ?? "").trim(), phone = String(meta.phone ?? "").trim();
  const { data } = await db.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const month = Number(meta.birth_month) || null, day = Number(meta.birth_day) || null;
  const newCode = () => Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
  if (!data) {
    let referredBy: string | null = null;
    const ref = String(meta.ref ?? "").trim().toUpperCase();
    if (ref) referredBy = (await db.from("profiles").select("id").eq("referral_code", ref).maybeSingle()).data?.id ?? null;
    const row = { id: user.id, email: user.email ?? null, full_name: name, phone: phone || null, marketing_consent: !!meta.marketing_consent, birth_month: month, birth_day: day, referral_code: newCode(), referred_by: referredBy };
    await db.from("profiles").insert(row);
    return row;
  }
  const patch: Record<string, string> = {};
  if (!data.full_name && name) patch.full_name = name;
  if (!data.phone && phone) patch.phone = phone;
  if (!data.email && user.email) patch.email = user.email;
  if (!data.referral_code) patch.referral_code = newCode();
  const extra: Record<string, number> = {};
  if (!data.birth_month && month) extra.birth_month = month;
  if (!data.birth_day && day) extra.birth_day = day;
  if (Object.keys(patch).length || Object.keys(extra).length) { await db.from("profiles").update({ ...patch, ...extra }).eq("id", user.id); return { ...data, ...patch, ...extra }; }
  return data;
}
