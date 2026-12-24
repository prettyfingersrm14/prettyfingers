import { NextResponse } from "next/server";
import { createAdmin } from "@/lib/supabase/admin";
import { initPaystack } from "@/lib/paystack";
import { siteUrl } from "@/lib/site-url";

/** Public payment link (the reference is the secret). Used for held bookings and for balance links the owner sends. */
export async function GET(req: Request, { params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const origin = siteUrl(req);
  const db = createAdmin();
  const { data: pay } = await db.from("payments").select("*, bookings!inner(status,user_id, profiles(email))").eq("paystack_reference", reference).maybeSingle();
  const okStatus = pay?.kind === "balance" ? ["confirmed", "completed", "no_show"] : ["pending"];
  if (!pay || pay.status !== "initiated" || !okStatus.includes(pay.bookings.status) || !pay.bookings.profiles?.email) return NextResponse.redirect(`${origin}/book/done?reference=${reference}`);
  try { return NextResponse.redirect(await initPaystack({ email: pay.bookings.profiles.email, amountKobo: pay.amount_kobo, reference, callback: `${origin}/book/done` })); }
  catch { return NextResponse.redirect(`${origin}/book/done?reference=${reference}`); }
}
