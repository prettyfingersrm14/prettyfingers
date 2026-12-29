"use server";
import { revalidatePath } from "next/cache";
import sizeOf from "image-size";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireAdmin, toKobo, paidOf, refundedOf } from "@/lib/admin";
import { notifyBooking, bookingData } from "@/lib/notify";
import { sendTemplate } from "@/lib/mail";
import { settlePayment, refundPaystack } from "@/lib/paystack";
import { toDate } from "@/lib/time";
import { availableOffers } from "@/lib/offers";
import { money } from "@/lib/admin";

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const PUBLIC = [
  "/", "/services", "/services/manicure", "/services/gel", "/services/acrylic",
  "/services/nail-art", "/services/pedicure", "/services/home",
  "/portfolio", "/contact", "/about", "/policy", "/privacy", "/terms", "/sitemap.xml",
];
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const num = (f: FormData, k: string) => Number(f.get(k) ?? 0) || 0;
const bool = (f: FormData, k: string) => f.get(k) === "on";
const slugify = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const rev = (...p: string[]) => p.forEach((x) => revalidatePath(x));

async function upload(db: SupabaseClient, file: FormDataEntryValue | null, folder: string) {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const buf = Buffer.from(await file.arrayBuffer());
  let w = 0, h = 0;
  try { const d = sizeOf(buf); w = d.width ?? 0; h = d.height ?? 0; } catch { /* dimensions optional */ }
  const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await db.storage.from("media").upload(path, buf, { contentType: file.type || "image/jpeg" });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return { url: db.storage.from("media").getPublicUrl(path).data.publicUrl, w, h };
}
/** Delete if unused; if bookings reference the row, hide it instead. */
async function removeOrHide(db: SupabaseClient, table: string, id: string) {
  const { error } = await db.from(table).delete().eq("id", id);
  if (error) await db.from(table).update({ active: false }).eq("id", id);
}

// ---------- catalogue ----------
export async function saveCategory(f: FormData) {
  const { db } = await requireAdmin();
  const id = str(f, "id"), img = await upload(db, f.get("image"), "categories");
  const row: Record<string, unknown> = { name: str(f, "name"), slug: slugify(str(f, "slug") || str(f, "name")), tagline: str(f, "tagline"), body: str(f, "body"), best_for: str(f, "best_for"), mood: str(f, "mood") || "petal", sort_order: num(f, "sort_order"), active: bool(f, "active") };
  if (img) row.image_url = img.url; else if (str(f, "image_url")) row.image_url = str(f, "image_url");
  const { error } = id ? await db.from("categories").update(row).eq("id", id) : await db.from("categories").insert(row);
  if (error) throw new Error(error.message);
  rev("/admin/services", ...PUBLIC);
}
export async function deleteCategory(f: FormData) { const { db } = await requireAdmin(); await removeOrHide(db, "categories", str(f, "id")); rev("/admin/services", ...PUBLIC); }

export async function saveSub(f: FormData) {
  const { db } = await requireAdmin();
  const id = str(f, "id"), img = await upload(db, f.get("image"), "services");
  const opts = ["full", "deposit", "at_salon"].filter((o) => bool(f, `pay_${o}`));
  const row: Record<string, unknown> = {
    category_id: str(f, "category_id"), name: str(f, "name"), slug: slugify(str(f, "slug") || str(f, "name")), description: str(f, "description"), kind: str(f, "kind") === "home" ? "home" : "salon",
    price_kobo: toKobo(num(f, "price")), duration_min: Math.max(5, num(f, "duration_min")), buffer_min: Math.max(0, num(f, "buffer_min")), payment_options: opts.length ? opts : ["full", "deposit", "at_salon"],
    deposit_percent: Math.min(100, Math.max(1, num(f, "deposit_percent") || 30)), sort_order: num(f, "sort_order"), active: bool(f, "active"),
  };
  if (img) row.image_url = img.url; else if (str(f, "image_url")) row.image_url = str(f, "image_url");
  const { error } = id ? await db.from("sub_services").update(row).eq("id", id) : await db.from("sub_services").insert(row);
  if (error) throw new Error(error.message);
  rev("/admin/services", ...PUBLIC);
}
export async function deleteSub(f: FormData) { const { db } = await requireAdmin(); await removeOrHide(db, "sub_services", str(f, "id")); rev("/admin/services", ...PUBLIC); }

export async function saveArea(f: FormData) {
  const { db } = await requireAdmin(); const id = str(f, "id");
  const row = { name: str(f, "name"), transport_fee_kobo: toKobo(num(f, "fee")), needs_approval: bool(f, "needs_approval"), active: bool(f, "active") };
  const { error } = id ? await db.from("service_areas").update(row).eq("id", id) : await db.from("service_areas").insert(row);
  if (error) throw new Error(error.message);
  rev("/admin/areas");
}
export async function deleteArea(f: FormData) { const { db } = await requireAdmin(); await removeOrHide(db, "service_areas", str(f, "id")); rev("/admin/areas"); }

// ---------- hours and settings ----------
export async function saveHours(f: FormData) {
  const { db } = await requireAdmin();
  for (let d = 0; d < 7; d++) await db.from("working_hours").upsert({ weekday: d, is_open: bool(f, `open_${d}`), open: str(f, `from_${d}`) || "09:00", close: str(f, `to_${d}`) || "18:00" });
  rev("/admin/availability", "/policy");
}
export async function addBlackout(f: FormData) { const { db } = await requireAdmin(); if (str(f, "date")) await db.from("blackout_dates").upsert({ date: str(f, "date"), reason: str(f, "reason") || null }); rev("/admin/availability"); }
export async function removeBlackout(f: FormData) { const { db } = await requireAdmin(); await db.from("blackout_dates").delete().eq("date", str(f, "date")); rev("/admin/availability"); }
export async function saveSettings(f: FormData) {
  const { db } = await requireAdmin();
  await db.from("business_settings").upsert({ id: 1, slot_interval_min: Math.max(5, num(f, "slot_interval_min")), min_notice_hours: num(f, "min_notice_hours"), max_advance_days: Math.max(1, num(f, "max_advance_days")), grace_minutes: num(f, "grace_minutes"), change_window_hours: num(f, "change_window_hours"), travel_buffer_min: num(f, "travel_buffer_min"), salon_open: bool(f, "salon_open"), home_open: bool(f, "home_open"), home_requires_approval: bool(f, "home_requires_approval"), hold_minutes: Math.min(60, Math.max(5, num(f, "hold_minutes") || 15)), late_change_fee_percent: Math.min(100, Math.max(0, num(f, "late_change_fee_percent"))) });
  rev("/admin/availability", "/policy");
}

// ---------- bookings ----------
export async function bookingAction(f: FormData) {
  const { db } = await requireAdmin();
  const id = str(f, "id"), op = str(f, "op");
  const { data: b } = await db.from("bookings").select("*, payments(id)").eq("id", id).single();
  if (!b) return;
  const set = (patch: Record<string, unknown>) => db.from("bookings").update(patch).eq("id", id);
  if (op === "approve" && b.status === "awaiting_approval") {
    if (b.payment_option === "at_salon") { await set({ status: "confirmed" }); await notifyBooking(db, id, "approved", { owner: false }); }
    else {
      const n = b.payments?.length ?? 0, ref = n ? `${b.reference}-${n + 1}` : b.reference;
      await db.from("payments").insert({ booking_id: id, paystack_reference: ref, kind: b.payment_option === "full" ? "full" : "deposit", amount_kobo: b.pay_now_kobo });
      await set({ status: "pending", hold_until: new Date(Date.now() + 24 * 3600_000).toISOString() });
      await notifyBooking(db, id, "approved", { owner: false, extra: { payUrl: `${SITE()}/pay/${ref}` } });
    }
  } else if (op === "decline" && b.status === "awaiting_approval") { await set({ status: "cancelled" }); await notifyBooking(db, id, "declined", { owner: false, extra: { reason: str(f, "reason") } }); }
  else if (op === "complete" && b.status === "confirmed") { await set({ status: "completed" }); await notifyBooking(db, id, "thanks", { owner: false }); await rewardEmails(db, b.user_id); }
  else if (op === "noshow" && b.status === "confirmed") await set({ status: "no_show" });
  else if (op === "cancel" && ["pending", "awaiting_approval", "confirmed"].includes(b.status)) { await set({ status: "cancelled" }); await notifyBooking(db, id, "cancelled", { owner: false }); }
  rev("/admin", "/admin/bookings", `/admin/bookings/${b.reference}`);
}

export async function rescheduleAction(f: FormData) {
  const { db } = await requireAdmin();
  const id = str(f, "id"), date = str(f, "date"), time = str(f, "time");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(time)) return;
  const { data: b } = await db.from("bookings").select("reference,starts_at,ends_at").eq("id", id).single();
  if (!b) return;
  const start = toDate(date, time), span = new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime();
  const { error } = await db.from("bookings").update({ starts_at: start.toISOString(), ends_at: new Date(start.getTime() + span).toISOString(), reminded_24h: false, reminded_2h: false }).eq("id", id);
  if (error) throw new Error(error.code === "23P01" ? "That time overlaps another booking." : error.message);
  await notifyBooking(db, id, "rescheduled", { owner: false });
  rev("/admin", "/admin/bookings", `/admin/bookings/${b.reference}`);
}

// ---------- payments ----------
export async function recordPayment(f: FormData) {
  const { db } = await requireAdmin();
  const id = str(f, "id"), amount = toKobo(num(f, "amount")), method = ["transfer", "pos"].includes(str(f, "method")) ? str(f, "method") : "cash";
  if (amount <= 0) return;
  const { data: b } = await db.from("bookings").select("reference,status,total_kobo,payments(kind,amount_kobo,status)").eq("id", id).single();
  if (!b) return;
  const paid = paidOf(b.payments);
  await db.from("payments").insert({ booking_id: id, kind: paid === 0 ? (amount >= b.total_kobo ? "full" : "deposit") : "balance", amount_kobo: amount, status: "success", method });
  if (b.status === "pending") await db.from("bookings").update({ status: "confirmed" }).eq("id", id);
  const x = await bookingData(db, id);
  if (x?.d.email) await sendTemplate(x.d.email, "receipt", { ...x.d, amount: money(amount) });
  rev("/admin", "/admin/payments", "/admin/bookings", `/admin/bookings/${b.reference}`);
}

export async function refundAction(f: FormData) {
  const { db } = await requireAdmin();
  const payId = str(f, "payment_id"), amount = toKobo(num(f, "amount")), mode = str(f, "mode");
  const { data: p } = await db.from("payments").select("*, bookings(id,reference,payments(kind,amount_kobo,status))").eq("id", payId).single();
  if (!p || p.status !== "success" || p.kind === "refund") return;
  const remaining = p.amount_kobo - refundedOf(p.bookings.payments.filter((x: { kind: string }) => x.kind === "refund"));
  if (amount <= 0 || amount > remaining) throw new Error(`Refund must be between ₦1 and ${money(remaining)}.`);
  if (mode === "paystack") await refundPaystack(p.paystack_reference, amount);
  await db.from("payments").insert({ booking_id: p.booking_id, kind: "refund", amount_kobo: amount, status: "success", method: mode === "paystack" ? "paystack" : "transfer" });
  if (amount === remaining) await db.from("payments").update({ status: "refunded" }).eq("id", payId);
  const x = await bookingData(db, p.booking_id);
  if (x?.d.email) await sendTemplate(x.d.email, "refund", { ...x.d, amount: money(amount) });
  rev("/admin", "/admin/payments", "/admin/bookings", `/admin/bookings/${p.bookings.reference}`);
}
export async function reconcileAction(f: FormData) { const { db } = await requireAdmin(); await settlePayment(db, str(f, "reference")); rev("/admin", "/admin/payments", "/admin/bookings"); }

// ---------- reviews, promotions ----------
export async function reviewAction(f: FormData) {
  const { db } = await requireAdmin(); const id = str(f, "id"), op = str(f, "op");
  if (op === "delete") await db.from("reviews").delete().eq("id", id); else await db.from("reviews").update({ approved: op === "approve" }).eq("id", id);
  rev("/admin/reviews", "/", "/portfolio");
}
export async function savePromo(f: FormData) {
  const { db } = await requireAdmin(); const id = str(f, "id");
  const pct = num(f, "percent_off"), amt = toKobo(num(f, "amount_off")), subs = f.getAll("sub_ids").map(String);
  const row = { code: str(f, "code").toUpperCase(), percent_off: pct > 0 ? Math.min(100, pct) : null, amount_off_kobo: pct > 0 ? null : amt || null, starts_at: str(f, "starts_at") ? toDate(str(f, "starts_at"), "00:00").toISOString() : null, expires_at: str(f, "expires_at") ? toDate(str(f, "expires_at"), "23:59").toISOString() : null, usage_limit: num(f, "usage_limit") || null, sub_service_ids: subs.length ? subs : null, active: bool(f, "active") };
  const { error } = id ? await db.from("promotions").update(row).eq("id", id) : await db.from("promotions").insert(row);
  if (error) throw new Error(error.message);
  rev("/admin/promotions");
}
export async function deletePromo(f: FormData) { const { db } = await requireAdmin(); await db.from("promotions").delete().eq("id", str(f, "id")); rev("/admin/promotions"); }

// ---------- portfolio and site content ----------
export async function uploadGallery(f: FormData) {
  const { db } = await requireAdmin();
  const tags = [...f.getAll("tags").map(String), ...str(f, "new_tag").split(",").map((t) => t.trim())].filter(Boolean);
  for (const file of f.getAll("images")) {
    const up = await upload(db, file, "gallery");
    if (up) await db.from("gallery_items").insert({ image_url: up.url, width: up.w || 1000, height: up.h || 1300, tags, featured: bool(f, "featured"), sort_order: -1 });
  }
  rev("/admin/portfolio", ...PUBLIC);
}
export async function saveGalleryItem(f: FormData) {
  const { db } = await requireAdmin();
  await db.from("gallery_items").update({ caption: str(f, "caption") || null, tags: str(f, "tags").split(",").map((t) => t.trim()).filter(Boolean), featured: bool(f, "featured"), active: bool(f, "active"), sort_order: num(f, "sort_order") }).eq("id", str(f, "id"));
  rev("/admin/portfolio", ...PUBLIC);
}
export async function deleteGalleryItem(f: FormData) { const { db } = await requireAdmin(); await db.from("gallery_items").delete().eq("id", str(f, "id")); rev("/admin/portfolio", ...PUBLIC); }

export async function saveSiteContent(f: FormData) {
  const { db } = await requireAdmin(); const photo = await upload(db, f.get("owner_photo"), "owner");
  const row: Record<string, unknown> = { id: 1 };
  for (const k of ["whatsapp", "phone", "email", "address", "hours_text", "instagram", "facebook", "tiktok", "owner_name", "owner_title", "owner_bio", "owner_story"]) row[k] = str(f, k);
  if (photo) row.owner_photo_url = photo.url;
  const { error } = await db.from("site_content").upsert(row);
  if (error) throw new Error(error.message);
  rev("/admin/content", ...PUBLIC, "/privacy");
}

// ---------- follow-ups for unfinished bookings ----------
async function followUpOne(db: SupabaseClient, id: string) {
  const x = await bookingData(db, id);
  if (!x?.d.email) return false;
  await sendTemplate(x.d.email, "followup", x.d);
  await db.from("bookings").update({ followed_up_at: new Date().toISOString() }).eq("id", id);
  return true;
}
export async function followUp(f: FormData) { const { db } = await requireAdmin(); await followUpOne(db, str(f, "id")); rev("/admin", "/admin/bookings"); }
export async function followUpAll() {
  const { db } = await requireAdmin();
  const { data } = await db.from("bookings").select("id").eq("status", "expired").is("followed_up_at", null).gte("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString()).limit(100);
  for (const b of data ?? []) await followUpOne(db, b.id);
  rev("/admin", "/admin/bookings");
}

// ---------- rewards emails ----------
/** After a visit is completed: tell the customer if a loyalty reward was just earned, and thank whoever referred them. */
async function rewardEmails(db: SupabaseClient, userId: string | null) {
  if (!userId) return;
  try {
    const { stats, offers } = await availableOffers(db, userId);
    const me = (await db.from("profiles").select("full_name,email,referred_by").eq("id", userId).maybeSingle()).data;
    const s = stats.settings;
    if (s.loyalty_enabled && stats.completed > 0 && stats.completed % s.loyalty_visits === 0 && me?.email) {
      await sendTemplate(me.email, "reward", { name: me.full_name, heading: "You've earned a loyalty reward", intro: `That was visit number ${stats.completed}. Your next booking has <b>${s.loyalty_percent}% off</b>, applied for you at checkout. Thank you for coming back to us.` });
    }
    if (s.referral_enabled && stats.completed === 1 && me?.referred_by) {
      const ref = (await db.from("profiles").select("full_name,email").eq("id", me.referred_by).maybeSingle()).data;
      if (ref?.email) await sendTemplate(ref.email, "reward", { name: ref.full_name, heading: "Thank you for sharing us", intro: `${String(me.full_name || "Your friend").split(" ")[0]} has just enjoyed their first visit. As a thank-you, your next booking has <b>${s.referral_reward_percent}% off</b>, applied at checkout.` });
    }
    void offers;
  } catch (e) { console.error("reward email failed", e); }
}

// ---------- blocked time ----------
export async function addBlock(f: FormData) {
  const { db } = await requireAdmin();
  const kind = str(f, "kind") === "daily" ? "daily" : "once", from = str(f, "from"), to = str(f, "to");
  if (!/^\d{2}:\d{2}$/.test(from) || !/^\d{2}:\d{2}$/.test(to) || to <= from) throw new Error("Choose a start time that's before the end time.");
  const days = f.getAll("weekdays").map(Number).filter((n) => n >= 0 && n <= 6);
  if (kind === "once" && !/^\d{4}-\d{2}-\d{2}$/.test(str(f, "date"))) throw new Error("Choose the date to block.");
  const { error } = await db.from("time_blocks").insert({ kind, date: kind === "once" ? str(f, "date") : null, start_time: from, end_time: to, weekdays: kind === "daily" && days.length ? days : null, reason: str(f, "reason") || null });
  if (error) throw new Error(error.message);
  rev("/admin/availability", "/admin/bookings");
}
export async function removeBlock(f: FormData) { const { db } = await requireAdmin(); await db.from("time_blocks").delete().eq("id", str(f, "id")); rev("/admin/availability", "/admin/bookings"); }

// ---------- policy and rewards settings ----------
export async function savePolicy(f: FormData) {
  const { db } = await requireAdmin();
  await db.from("business_settings").upsert({ id: 1,
    late_change_rule: str(f, "late_change_rule") === "percent_fee" ? "percent_fee" : "new_deposit", deposit_non_refundable: bool(f, "deposit_non_refundable"),
    default_deposit_percent: Math.min(100, Math.max(1, num(f, "default_deposit_percent") || 30)), late_arrival_fee_kobo: toKobo(num(f, "late_arrival_fee")),
    design_change_min_kobo: toKobo(num(f, "design_change_min")), design_change_max_kobo: toKobo(Math.max(num(f, "design_change_min"), num(f, "design_change_max"))),
    repair_window_hours: Math.max(0, num(f, "repair_window_hours")), policy_notes: str(f, "policy_notes") || null });
  rev("/admin/availability", "/policy");
}
export async function saveRewards(f: FormData) {
  const { db } = await requireAdmin();
  const pct = (k: string, d: number) => Math.min(100, Math.max(0, Math.round(num(f, k)) || d));
  await db.from("business_settings").upsert({ id: 1, birthday_enabled: bool(f, "birthday_enabled"), birthday_percent: pct("birthday_percent", 15), loyalty_enabled: bool(f, "loyalty_enabled"), loyalty_visits: Math.max(1, Math.round(num(f, "loyalty_visits")) || 5), loyalty_percent: pct("loyalty_percent", 20), referral_enabled: bool(f, "referral_enabled"), referral_new_percent: pct("referral_new_percent", 10), referral_reward_percent: pct("referral_reward_percent", 15) });
  rev("/admin/rewards");
}

// ---------- extra charges from the policy (late arrival, design changes) ----------
export async function addCharge(f: FormData) {
  const { db } = await requireAdmin();
  const id = str(f, "id"), kind = str(f, "kind");
  const { data: b } = await db.from("bookings").select("reference,late_fee_kobo").eq("id", id).single();
  const { data: s } = await db.from("business_settings").select("late_arrival_fee_kobo,design_change_min_kobo,design_change_max_kobo").eq("id", 1).maybeSingle();
  if (!b) return;
  let amount = 0, reason = "";
  if (kind === "late") { amount = s?.late_arrival_fee_kobo ?? 300000; reason = "Late arrival fee"; }
  else { amount = Math.min(s?.design_change_max_kobo ?? 200000, Math.max(s?.design_change_min_kobo ?? 50000, toKobo(num(f, "amount")))); reason = "Design change fee"; }
  await db.from("bookings").update({ late_fee_kobo: b.late_fee_kobo + amount }).eq("id", id);
  await db.from("booking_events").insert({ booking_id: id, kind: "fee", reason, fee_kobo: amount });
  rev("/admin", "/admin/bookings", `/admin/bookings/${b.reference}`);
}
export async function deleteOffline(f: FormData) { const { db } = await requireAdmin(); await db.from("bookings").delete().eq("id", str(f, "id")).eq("source", "offline"); rev("/admin/offline", "/admin", "/admin/reports"); }
