"use client";
import { useState } from "react";
import type { Review } from "@/lib/site";

const PER = 3;
export default function Testimonials({ reviews, variant = "dark" }: { reviews: Review[]; variant?: "dark" | "light" }) {
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(reviews.length / PER));
  const go = (d: number) => setPage((p) => Math.min(pages - 1, Math.max(0, p + d)));
  if (!reviews.length) return <div className={`tm ${variant}`}><div className="quotes"><figure className="quote"><blockquote>Reviews from our clients will appear here. Had an appointment? Share how it went from your account.</blockquote></figure></div></div>;
  return (
    <div className={`tm ${variant}`}>
      <div className="quotes" key={page} aria-live="polite">
        {reviews.slice(page * PER, page * PER + PER).map((r, i) => (
          <figure className="quote" style={{ animationDelay: `${i * 90}ms` }} key={r.id}>
            <div className="stars" aria-label={`${r.rating} out of 5 stars`}>{"★".repeat(r.rating)}</div>
            <blockquote>{r.text}</blockquote>
            <figcaption>{r.name}{r.service ? ` · ${r.service}` : ""}</figcaption>
          </figure>
        ))}
      </div>
      {pages > 1 && (
        <div className="tm-nav">
          <button type="button" aria-label="Previous reviews" disabled={page === 0} onClick={() => go(-1)}>←</button>
          <span className="tm-dots" aria-hidden="true">{Array.from({ length: pages }, (_, i) => <i key={i} className={i === page ? "on" : ""} />)}</span>
          <button type="button" aria-label="Next reviews" disabled={page === pages - 1} onClick={() => go(1)}>→</button>
        </div>
      )}
    </div>
  );
}
