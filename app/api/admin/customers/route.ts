import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";

export async function GET(req: Request) {
  const { db } = await requireAdmin();
  const q = (new URL(req.url).searchParams.get("q") ?? "").replace(/[,()%*]/g, " ").trim();
  let query = db.from("profiles").select("id,full_name,email,phone,marketing_consent").not("email", "is", null).order("full_name").limit(15);
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
  const { data } = await query;
  return NextResponse.json({ customers: data ?? [] });
}
