import { NextResponse } from "next/server";
import { sendTemplate } from "@/lib/mail";

export const runtime = "nodejs";

const TO = process.env.CONTACT_TO ?? "prettyfingersrm14@gmail.com";
const hits = new Map<string, number[]>(); // light per-instance rate limit; add a real one (e.g. Upstash) later

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const oneLine = (v: string) => v.replace(/[\r\n]+/g, " ");

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }

  if (clean(body.website, 100)) return NextResponse.json({ ok: true }); // honeypot: bots fill this

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= 5) return NextResponse.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const name = oneLine(clean(body.name, 80));
  const email = oneLine(clean(body.email, 120));
  const phone = oneLine(clean(body.phone, 30));
  const topic = oneLine(clean(body.topic, 40)) || "General";
  const message = clean(body.message, 3000);
  if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5)
    return NextResponse.json({ error: "Please fill in your name, a valid email and a message." }, { status: 400 });

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    if (process.env.NODE_ENV !== "production") {
      console.log("[contact:dev, SMTP not configured] would send to", TO, { name, email, phone, topic, message });
      return NextResponse.json({ ok: true, dev: true });
    }
    return NextResponse.json({ error: "Messages can't be sent right now. Please use WhatsApp instead." }, { status: 503 });
  }

  const ok = await sendTemplate(TO, "owner_contact", { customer: name, email, phone, topic, message }, email);
  return ok ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Something went wrong sending your message. Please try WhatsApp." }, { status: 502 });
}
