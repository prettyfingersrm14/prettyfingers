import { NextResponse } from "next/server";
import { createAdmin } from "@/lib/supabase/admin";
import { slotsFor } from "@/lib/booking-server";
import { resolveCart, parseItems } from "@/lib/cart";

export async function GET(req: Request) {
  const u = new URL(req.url), date = u.searchParams.get("date") ?? "", exclude = u.searchParams.get("exclude");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ slots: [] }, { status: 400 });
  const db = createAdmin();
  if (exclude) { // rescheduling: reuse the existing booking's length
    const { data: b } = await db.from("bookings").select("id,starts_at,ends_at").eq("reference", exclude).maybeSingle();
    if (!b) return NextResponse.json({ slots: [] }, { status: 404 });
    const span = Math.round((new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60_000);
    const { slots } = await slotsFor(db, { duration_min: span, buffer_min: 0, kind: "salon" }, date, b.id);
    return NextResponse.json({ slots });
  }
  const cart = await resolveCart(db, parseItems(u.searchParams.get("items")));
  if ("error" in cart) return NextResponse.json({ slots: [], error: cart.error }, { status: 400 });
  const { slots } = await slotsFor(db, { duration_min: cart.duration, buffer_min: cart.buffer, kind: cart.kind }, date);
  return NextResponse.json({ slots });
}
