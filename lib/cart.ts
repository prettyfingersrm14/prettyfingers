import type { SupabaseClient } from "@supabase/supabase-js";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type PayOpt = "full" | "deposit" | "at_salon";
export interface ResolvedCart {
  lines: { sub: any; qty: number }[]; kind: "salon" | "home"; duration: number; buffer: number; options: PayOpt[];
  subtotal: number; title: string; partySize: number;
}

/** Validates a cart of {sub, qty} against the database and works out time, price and allowed payment options. */
export async function resolveCart(db: SupabaseClient, input: unknown): Promise<ResolvedCart | { error: string }> {
  if (!Array.isArray(input) || input.length === 0 || input.length > 8) return { error: "Please choose at least one treatment." };
  const wanted = new Map<string, number>();
  for (const i of input) {
    const id = String(i?.sub ?? ""), q = Math.round(Number(i?.qty));
    if (!/^[0-9a-f-]{36}$/.test(id) || !(q >= 1 && q <= 6)) return { error: "That selection isn't valid." };
    wanted.set(id, (wanted.get(id) ?? 0) + q);
  }
  const { data } = await db.from("sub_services").select("*, categories(active)").in("id", [...wanted.keys()]);
  if (!data || data.length !== wanted.size || data.some((s: any) => !s.active || !s.categories?.active)) return { error: "One of those treatments isn't available any more." };
  if (new Set(data.map((s: any) => s.kind)).size > 1) return { error: "Home visits and studio treatments are booked separately." };
  const lines = [...wanted.keys()].map((id) => ({ sub: data.find((s: any) => s.id === id), qty: wanted.get(id)! }));
  const options = (["full", "deposit", "at_salon"] as PayOpt[]).filter((o) => lines.every((l) => l.sub.payment_options.includes(o)));
  if (!options.length) return { error: "Those treatments can't be paid for together. Please book them separately." };
  return {
    lines, kind: lines[0].sub.kind, options,
    duration: lines.reduce((n, l) => n + l.sub.duration_min * l.qty, 0),
    buffer: Math.max(...lines.map((l) => l.sub.buffer_min)),
    subtotal: lines.reduce((n, l) => n + l.sub.price_kobo * l.qty, 0),
    title: lines.map((l) => (l.qty > 1 ? `${l.sub.name} ×${l.qty}` : l.sub.name)).join(" + "),
    partySize: Math.max(...lines.map((l) => l.qty)),
  };
}

/** "id:qty,id:qty" (used in URLs) -> cart input */
export const parseItems = (s: string | null) => (s ?? "").split(",").filter(Boolean).map((p) => { const [sub, qty] = p.split(":"); return { sub, qty: Number(qty || 1) }; });
