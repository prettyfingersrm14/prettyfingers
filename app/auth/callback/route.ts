import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get("code"), next = u.searchParams.get("next") ?? "/account";
  if (code) await (await createClient()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(new URL(next.startsWith("/") && !next.startsWith("//") ? next : "/account", u.origin));
}
