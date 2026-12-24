import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { availableOffers } from "@/lib/offers";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ offers: [] });
  const { offers } = await availableOffers(createAdmin(), user.id);
  return NextResponse.json({ offers });
}
