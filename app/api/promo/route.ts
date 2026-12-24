import { NextResponse } from "next/server";
import { createAdmin } from "@/lib/supabase/admin";
import { findPromo } from "@/lib/booking-server";
import { parseItems } from "@/lib/cart";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const ids = parseItems(u.searchParams.get("items")).map((i) => i.sub);
  const p = await findPromo(createAdmin(), u.searchParams.get("code") ?? "", ids);
  if (!p) return NextResponse.json({ ok: false, error: "That code isn't valid for these treatments." });
  return NextResponse.json({ ok: true, code: p.code, percent_off: p.percent_off, amount_off: p.amount_off_kobo ? p.amount_off_kobo / 100 : null, eligible: p.eligible });
}
