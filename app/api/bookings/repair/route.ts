import { NextResponse } from "next/server";
import { getUser } from "@/lib/supabase/server";
import { createAdmin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/booking-server";
import { notifyOwner } from "@/lib/notify";
import { sendTemplate } from "@/lib/mail";

export async function POST(req: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { reference, note } = await req.json().catch(() => ({}));
  const db = createAdmin();
  const { data: b } = await db.from("bookings").select("id,reference,title,starts_at,status,profiles(full_name,phone)").eq("reference", reference).eq("user_id", user.id).maybeSingle();
  const s = await getSettings(db);
  if (!b || b.status !== "completed") return NextResponse.json({ error: "Repairs can be requested for completed appointments." }, { status: 400 });
  if (Date.now() - new Date(b.starts_at).getTime() > s.repair_window_hours * 3600_000) return NextResponse.json({ error: `Free repairs are available within ${s.repair_window_hours} hours of your appointment.` }, { status: 400 });
  const text = typeof note === "string" ? note.trim().slice(0, 500) : "";
  if (text.length < 3) return NextResponse.json({ error: "Please tell us what happened to the nail(s)." }, { status: 400 });
  await db.from("booking_events").insert({ booking_id: b.id, kind: "repair", reason: "Free repair request", details: text });
  const prof = b.profiles as unknown as { full_name?: string; phone?: string } | null;
  await notifyOwner("Free repair request", `${prof?.full_name ?? "A customer"} (${prof?.phone ?? "no phone"}) asked for a repair on ${b.title}: ${text}`, { reference: b.reference, adminUrl: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/admin/bookings/${b.reference}` });
  if (user.email) await sendTemplate(user.email, "owner_note", { heading: "We've got your repair request", intro: "Thank you for letting us know. We'll be in touch shortly to arrange your free repair.", reference: b.reference, service: b.title ?? "" });
  return NextResponse.json({ ok: true });
}
