import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { slotsFor, findPromo, getSettings } from "@/lib/booking-server";
import { cartTotals, discountFor, type PayOption } from "@/lib/pricing";
import { resolveCart } from "@/lib/cart";
import { ensureProfile } from "@/lib/profile";
import { toDate } from "@/lib/time";
import { initPaystack } from "@/lib/paystack";
import { notifyBooking } from "@/lib/notify";
import { siteUrl } from "@/lib/site-url";
import { availableOffers } from "@/lib/offers";

/* eslint-disable @typescript-eslint/no-explicit-any */
const err = (error: string, status: number) => NextResponse.json({ error }, { status });
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const newRef = () => "PF-" + Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return err("Please sign in to book.", 401);
  const b = await req.json().catch(() => null);
  if (!b) return err("Invalid request.", 400);
  const db = createAdmin();
  await ensureProfile(user);

  const cart = await resolveCart(db, b.items);
  if ("error" in cart) return err(cart.error, 400);

  const date = text(b.date, 10), time = text(b.time, 5);
  const { slots, span, settings } = await slotsFor(db, { duration_min: cart.duration, buffer_min: cart.buffer, kind: cart.kind }, date);
  if ((cart.kind === "home" && !settings.home_open) || (cart.kind === "salon" && !settings.salon_open)) return err("Bookings for this option are paused right now. Please contact us.", 403);
  if (!slots.includes(time)) return err("That time was just taken. Please choose another.", 409);

  let area: { id: string; transport_fee_kobo: number; needs_approval: boolean } | null = null;
  const address = text(b.address, 300);
  if (cart.kind === "home") {
    if (address.length < 5) return err("Please enter the address for your visit.", 400);
    area = (await db.from("service_areas").select("*").eq("id", b.area).eq("active", true).maybeSingle()).data;
    if (!area) return err("Please choose your area.", 400);
  }
  const phone = text(b.phone, 30);
  if (phone.replace(/\D/g, "").length < 7) return err("Please add a phone number we can reach you on.", 400);
  const option = (cart.options as PayOption[]).includes(b.option) ? (b.option as PayOption) : null;
  if (!option) return err("Please choose how you'd like to pay.", 400);

  const offerId = typeof b.offer === "string" ? b.offer : "";
  if (offerId && b.promo) return err("Please use either an offer or a promo code, not both.", 400);
  let offerPct = 0;
  if (offerId) {
    const o = (await availableOffers(db, user.id)).offers.find((x) => x.id === offerId);
    if (!o) return err("That offer isn't available any more.", 400);
    offerPct = o.percent;
  }
  const promo = b.promo ? await findPromo(db, String(b.promo), cart.lines.map((l) => l.sub.id)) : null;
  const eligible = promo ? cart.lines.filter((l) => !promo.eligible || promo.eligible.includes(l.sub.id)).reduce((n, l) => n + l.sub.price_kobo * l.qty, 0) : 0;
  const discount = offerPct ? Math.round((cart.subtotal * offerPct) / 100) : promo ? discountFor(eligible, { percent_off: promo.percent_off, amount_off: promo.amount_off_kobo }) : 0;
  const transport = area?.transport_fee_kobo ?? 0;
  const q = cartTotals(cart.lines.map((l) => ({ price: l.sub.price_kobo, qty: l.qty, depositPercent: l.sub.deposit_percent })), transport, discount, option);

  // Only home visits can need approval: in areas flagged by the admin, or for every home visit if that switch is on.
  const needsApproval = cart.kind === "home" && (!!area?.needs_approval || settings.home_requires_approval);
  const status = needsApproval ? "awaiting_approval" : option === "at_salon" ? "confirmed" : "pending";
  const starts = toDate(date, time), reference = newRef();
  const { data: booking, error } = await db.from("bookings").insert({
    reference, user_id: user.id, sub_service_id: cart.lines[0].sub.id, kind: cart.kind, area_id: area?.id ?? null, address: address || null,
    starts_at: starts.toISOString(), ends_at: new Date(starts.getTime() + span * 60_000).toISOString(), status, payment_option: option,
    service_kobo: cart.subtotal, transport_kobo: transport, discount_kobo: discount, total_kobo: q.total, pay_now_kobo: q.payNow,
    title: cart.title, party_size: cart.partySize, offer: offerId || null, promo_id: promo?.id ?? null, phone, notes: text(b.notes, 600) || null,
  }).select("id").single();
  if (error || !booking) return err(error?.code === "23P01" ? "That time was just taken. Please choose another." : "Could not create the booking. Please try again.", error?.code === "23P01" ? 409 : 500);

  await db.from("booking_items").insert(cart.lines.map((l) => ({ booking_id: booking.id, sub_service_id: l.sub.id, name: l.sub.name, quantity: l.qty, unit_price_kobo: l.sub.price_kobo, duration_min: l.sub.duration_min })));
  // reference photos: compressed in the browser, stored privately-by-obscurity under the booking id
  const urls: string[] = [];
  for (const [i, ph] of (Array.isArray(b.photos) ? b.photos.slice(0, 3) : []).entries()) {
    const m = /^data:(image\/(jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(ph));
    if (!m) continue;
    const buf = Buffer.from(m[3], "base64");
    if (buf.length > 2_500_000) continue;
    const path = `references/${booking.id}/${i}-${Math.random().toString(36).slice(2, 8)}.${m[2] === "jpeg" ? "jpg" : m[2]}`;
    const { error: ue } = await db.storage.from("media").upload(path, buf, { contentType: m[1] });
    if (!ue) urls.push(db.storage.from("media").getPublicUrl(path).data.publicUrl);
  }
  if (urls.length) await db.from("bookings").update({ reference_photos: urls }).eq("id", booking.id);
  if (promo) await db.from("promotions").update({ used_count: promo.used_count + 1 }).eq("id", promo.id);
  await db.from("profiles").update({ phone }).eq("id", user.id);

  if (status !== "pending") { await notifyBooking(db, booking.id); return NextResponse.json({ reference }); }
  await db.from("payments").insert({ booking_id: booking.id, paystack_reference: reference, kind: option === "full" ? "full" : "deposit", amount_kobo: q.payNow });
  try {
    const payUrl = await initPaystack({ email: user.email!, amountKobo: q.payNow, reference, callback: `${siteUrl(req)}/book/done` });
    return NextResponse.json({ reference, payUrl });
  } catch (e) {
    await db.from("bookings").update({ status: "cancelled" }).eq("id", booking.id);
    return err(e instanceof Error ? e.message : "Could not start payment.", 502);
  }
}
