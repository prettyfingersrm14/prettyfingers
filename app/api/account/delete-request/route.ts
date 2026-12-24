import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { notifyOwner } from "@/lib/notify";

export async function POST() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  await notifyOwner("Account deletion request", `${user.email} has asked for their account and personal data to be deleted. Please action this within a reasonable time and confirm with the customer.`, {});
  return NextResponse.json({ ok: true });
}
