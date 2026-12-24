import { NextResponse } from "next/server";
import crypto from "crypto";
import { createAdmin } from "@/lib/supabase/admin";
import { settlePayment } from "@/lib/paystack";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const raw = await req.text();
  const sig = req.headers.get("x-paystack-signature") ?? "";
  const expected = crypto.createHmac("sha512", process.env.PAYSTACK_SECRET_KEY ?? "").update(raw).digest("hex");
  if (!process.env.PAYSTACK_SECRET_KEY || sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return new NextResponse("Invalid signature", { status: 401 });
  const event = JSON.parse(raw);
  if (event.event === "charge.success" && event.data?.reference) await settlePayment(createAdmin(), event.data.reference);
  return NextResponse.json({ received: true });
}
