export type PayOption = "full" | "deposit" | "at_salon";
// Unit-agnostic: the browser passes naira, the server passes kobo.
export function quote(o: { price: number; transport: number; discount: number; option: PayOption; depositPercent: number }) {
  const total = Math.max(0, o.price + o.transport - o.discount);
  const payNow = o.option === "full" ? total : o.option === "deposit" ? Math.round((total * o.depositPercent) / 100) : 0;
  return { total, payNow, balance: total - payNow };
}
export function discountFor(price: number, promo?: { percent_off?: number | null; amount_off?: number | null } | null) {
  if (!promo) return 0;
  const d = promo.percent_off ? Math.round((price * promo.percent_off) / 100) : promo.amount_off ?? 0;
  return Math.min(d, price);
}

export interface CartLine { price: number; qty: number; depositPercent: number }
/** Totals for a multi-service, multi-person booking. Deposit is weighted by each line's own deposit percentage. */
export function cartTotals(lines: CartLine[], transport: number, discount: number, option: PayOption) {
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const total = Math.max(0, subtotal + transport - discount);
  const pct = subtotal ? lines.reduce((n, l) => n + l.price * l.qty * l.depositPercent, 0) / subtotal : 30;
  const payNow = option === "full" ? total : option === "deposit" ? Math.round((total * pct) / 100) : 0;
  return { subtotal, total, payNow, balance: total - payNow };
}
