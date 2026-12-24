import Link from "next/link";
import { windowOf } from "@/lib/paginate";

/** Server-side pagination: numbered links with previous/next and a "showing x–y of N" line. Keeps the other filters in the URL. */
export default function Pager({ page, size, total, base, params = {} }: { page: number; size: number; total: number; base: string; params?: Record<string, string | undefined> }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (total === 0) return null;
  const href = (p: number) => { const q = new URLSearchParams(); Object.entries(params).forEach(([k, v]) => { if (v) q.set(k, v); }); if (p > 1) q.set("page", String(p)); const s = q.toString(); return s ? `${base}?${s}` : base; };
  const from = (page - 1) * size + 1, to = Math.min(total, page * size);
  return (
    <nav className="pager" aria-label="Pagination">
      <p className="pager-info">Showing {from}–{to} of {total}</p>
      {pages > 1 && (
        <ul>
          <li>{page > 1 ? <Link href={href(page - 1)} aria-label="Previous page">←</Link> : <span className="off" aria-hidden="true">←</span>}</li>
          {windowOf(page, pages).map((p, i) => <li key={i}>{p === "…" ? <span className="gap">…</span> : <Link href={href(p)} className={p === page ? "on" : ""} aria-current={p === page ? "page" : undefined}>{p}</Link>}</li>)}
          <li>{page < pages ? <Link href={href(page + 1)} aria-label="Next page">→</Link> : <span className="off" aria-hidden="true">→</span>}</li>
        </ul>
      )}
    </nav>
  );
}
