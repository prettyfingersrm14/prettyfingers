import { NextResponse } from "next/server";
import { requireAdmin, toKobo } from "@/lib/admin";
import { toDate } from "@/lib/time";

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Records an order taken offline (walk-in, phone, WhatsApp) as a completed booking with its payment, so reports stay complete. */
export async function POST(req: Request) {
  const { db } = await requireAdmin();
  const b = await req.json().catch(() => ({}));
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 12).map((i: any) => ({ sub: /^[0-9a-f-]{36}$/.test(String(i.sub ?? "")) ? String(i.sub) : null, name: String(i.name ?? "").trim().slice(0, 80), qty: Math.min(10, Math.max(1, Math.round(Number(i.qty) || 1))), price: toKobo(Math.max(0, Number(i.price) || 0)), mins: Math.max(5, Math.round(Number(i.mins) || 60)) })).filter((i: any) => i.name);
  if (!items.length) return NextResponse.json({ error: "Add at least one service." }, { status: 400 });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date))) return NextResponse.json({ error: "Choose the date of the order." }, { status: 400 });
  const customerId = /^[0-9a-f-]{36}$/.test(String(b.customerId ?? "")) ? b.customerId : null;
  const name = String(b.name ?? "").trim().slice(0, 80);
  if (!customerId && name.length < 2) return NextResponse.json({ error: "Add the customer's name." }, { status: 400 });
  const total = items.reduce((n: number, i: any) => n + i.price * i.qty, 0), minutes = items.reduce((n: number, i: any) => n + i.mins * i.qty, 0);
  const paid = Math.min(total, Math.max(0, toKobo(Number(b.paid) || 0)));
  const method = ["cash", "transfer", "pos"].includes(b.method) ? b.method : "cash";
  const start = toDate(String(b.date), /^\d{2}:\d{2}$/.test(String(b.time)) ? String(b.time) : "12:00");
  const ref = "OF-" + Array.from({ length: 6 }, () => "ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 31)]).join("");
  const title = items.map((i: any) => (i.qty > 1 ? `${i.name} ×${i.qty}` : i.name)).join(" + ");
  const { data: bk, error } = await db.from("bookings").insert({
    reference: ref, source: "offline", user_id: customerId, guest_name: customerId ? null : name, guest_phone: customerId ? null : String(b.phone ?? "").slice(0, 30) || null,
    sub_service_id: items.find((i: any) => i.sub)?.sub ?? null, kind: "salon", starts_at: start.toISOString(), ends_at: new Date(start.getTime() + minutes * 60_000).toISOString(), status: "completed",
    payment_option: "full", service_kobo: total, total_kobo: total, title, party_size: Math.max(...items.map((i: any) => i.qty)), notes: String(b.notes ?? "").slice(0, 500) || null,
  }).select("id").single();
  if (error || !bk) return NextResponse.json({ error: error?.message ?? "Could not save the order." }, { status: 500 });
  await db.from("booking_items").insert(items.map((i: any) => ({ booking_id: bk.id, sub_service_id: i.sub, name: i.name, quantity: i.qty, unit_price_kobo: i.price, duration_min: i.mins })));
  if (paid > 0) await db.from("payments").insert({ booking_id: bk.id, kind: paid >= total ? "full" : "deposit", amount_kobo: paid, status: "success", method });
  return NextResponse.json({ ok: true, reference: ref });
}
