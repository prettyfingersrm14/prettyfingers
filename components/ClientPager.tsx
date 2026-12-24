"use client";
import { windowOf } from "@/lib/paginate";

/** In-page pagination for lists that are already loaded (e.g. the portfolio gallery). */
export default function ClientPager({ page, pages, onChange }: { page: number; pages: number; onChange: (p: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav className="pager" aria-label="Pagination">
      <ul>
        <li><button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Previous page">←</button></li>
        {windowOf(page, pages).map((p, i) => <li key={i}>{p === "…" ? <span className="gap">…</span> : <button type="button" className={p === page ? "on" : ""} aria-current={p === page ? "page" : undefined} onClick={() => onChange(p)}>{p}</button>}</li>)}
        <li><button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Next page">→</button></li>
      </ul>
    </nav>
  );
}
