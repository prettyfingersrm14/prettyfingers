import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { ensureProfile } from "@/lib/profile";

/** Any signed-in customer can leave a review. Reviews are checked by the owner before they're published. */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to leave a review." }, { status: 401 });
  const { rating, body, service } = await req.json().catch(() => ({}));
  const text = typeof body === "string" ? body.trim().slice(0, 1000) : "";
  if (!(rating >= 1 && rating <= 5) || text.length < 5) return NextResponse.json({ error: "Please add a rating and a few words." }, { status: 400 });
  const db = createAdmin();
  const profile = await ensureProfile(user);
  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count } = await db.from("reviews").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", since);
  if ((count ?? 0) >= 3) return NextResponse.json({ error: "You've shared a few reviews today already. Please try again tomorrow." }, { status: 429 });
  const { error } = await db.from("reviews").insert({ user_id: user.id, author_name: String(profile.full_name || "Client").split(" ")[0], rating: Math.round(rating), body: text, service_name: typeof service === "string" && service ? service.slice(0, 80) : null });
  if (error) return NextResponse.json({ error: "Could not save your review." }, { status: 400 });
  return NextResponse.json({ ok: true });
}
