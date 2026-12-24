import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { toDate, addDays, todayLagos, fmtWhen } from "@/lib/time";

/* eslint-disable @typescript-eslint/no-explicit-any */
const cell = (v: unknown) => { const s = String(v ?? ""); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const csv = (rows: unknown[][]) => "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
const n = (k: number) => (k / 100).toFixed(2);

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params, { db } = await requireAdmin();
  const u = new URL(req.url), today = todayLagos(), from = u.searchParams.get("from") ?? today.slice(0, 7) + "-01", to = u.searchParams.get("to") ?? today;
  const range = [toDate(from, "00:00").toISOString(), toDate(addDays(to, 1), "00:00").toISOString()];
  let rows: unknown[][] = [];
  if (kind === "bookings") {
    const { data } = await db.from("bookings").select("*, sub_services(name), profiles(full_name,phone,email), service_areas(name)").order("starts_at", { ascending: false });
    rows = [["Reference", "When", "Status", "Customer", "Phone", "Email", "Service", "Type", "Area", "Address", "Total (NGN)", "Payment option"], ...(data ?? []).map((b: any) => [b.reference, fmtWhen(b.starts_at), b.status, b.profiles?.full_name ?? b.guest_name, b.profiles?.phone ?? b.guest_phone ?? b.phone, b.profiles?.email, b.title ?? b.sub_services?.name, b.kind, b.service_areas?.name, b.address, n(b.total_kobo), b.payment_option])];
  } else if (kind === "payments" || kind === "revenue") {
    const { data } = await db.from("payments").select("*, bookings(reference, kind, title, guest_name, sub_services(name), profiles(full_name))").gte("created_at", range[0]).lt("created_at", range[1]).order("created_at");
    rows = [["Date", "Booking", "Customer", "Service", "Type", "Kind", "Amount (NGN)", "Status", "Method", "Reference"], ...(data ?? []).filter((p: any) => kind === "payments" || p.status === "success" || p.kind === "refund").map((p: any) => [fmtWhen(p.created_at), p.bookings?.reference, p.bookings?.profiles?.full_name ?? p.bookings?.guest_name, p.bookings?.title ?? p.bookings?.sub_services?.name, p.bookings?.kind, p.kind, (p.kind === "refund" ? "-" : "") + n(p.amount_kobo), p.status, p.method, p.paystack_reference])];
  } else if (kind === "customers") {
    const { data } = await db.from("profiles").select("*, bookings(status)").order("created_at");
    rows = [["Name", "Email", "Phone", "Joined", "Completed visits", "Offers consent"], ...(data ?? []).map((c: any) => [c.full_name, c.email, c.phone, fmtWhen(c.created_at), (c.bookings ?? []).filter((b: any) => b.status === "completed").length, c.marketing_consent ? "yes" : "no"])];
  } else return new NextResponse("Not found", { status: 404 });
  await db.from("business_settings").upsert({ id: 1, last_export_at: new Date().toISOString() });
  return new NextResponse(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pretty-fingers-${kind}-${today}.csv"` } });
}
