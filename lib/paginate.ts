/** Reads ?page= from search params and returns the range to ask the database for. */
export function pageOf(sp: { page?: string }, size = 20) {
  const page = Math.max(1, Math.floor(Number(sp.page) || 1));
  return { page, size, from: (page - 1) * size, to: page * size - 1 };
}
export function windowOf(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "…")[] = [1];
  const lo = Math.max(2, page - 1), hi = Math.min(pages - 1, page + 1);
  if (lo > 2) out.push("…");
  for (let i = lo; i <= hi; i++) out.push(i);
  if (hi < pages - 1) out.push("…");
  out.push(pages);
  return out;
}
