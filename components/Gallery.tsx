"use client";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import type { Work } from "@/lib/portfolio";
import Reveal from "./Reveal";
import ClientPager from "./ClientPager";

export default function Gallery({ works }: { works: Work[] }) {
  const filters = ["All", ...Array.from(new Set(works.flatMap((w) => w.tags)))];
  const [f, setF] = useState("All");
  const [open, setOpen] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const SIZE = 12;
  const list = f === "All" ? works : works.filter((w) => w.tags.includes(f));
  const pages = Math.max(1, Math.ceil(list.length / SIZE)), shown = list.slice((page - 1) * SIZE, page * SIZE);
  const goto = (p: number) => { setPage(p); document.getElementById("gallery-top")?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const go = useCallback((d: number) => setOpen((v) => (v === null ? v : (v + d + shown.length) % shown.length)), [shown.length]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", key);
    return () => { document.body.style.overflow = ""; window.removeEventListener("keydown", key); };
  }, [open, go]);

  const cur = open !== null ? shown[open] : null;
  return (
    <>
      <div id="gallery-top" className="filters" role="tablist" aria-label="Filter the portfolio">
        {filters.map((x) => (
          <button type="button" key={x} role="tab" aria-selected={f === x} className={f === x ? "on" : ""} onClick={() => { setF(x); setPage(1); }}>{x}</button>
        ))}
      </div>
      <div className="masonry">
        {shown.map((w, i) => (
          <Reveal key={f + page + w.src} delay={(i % 4) * 70} className="m-item">
            <button type="button" className="m-btn" onClick={() => setOpen(i)} aria-label={`Open photo ${i + 1}`}>
              <Image src={w.src} alt={w.alt} width={w.w} height={w.h} sizes="(min-width: 1200px) 25vw, (min-width: 760px) 33vw, 50vw" />
              <span className="chip">{w.tags[0]}</span>
            </button>
          </Reveal>
        ))}
      </div>
      <ClientPager page={page} pages={pages} onChange={goto} />
      {cur && (
        <div className="lb" role="dialog" aria-modal="true" aria-label="Photo viewer" onClick={() => setOpen(null)}>
          <button type="button" className="lb-x" onClick={() => setOpen(null)} aria-label="Close">×</button>
          <button type="button" className="lb-n lb-prev" onClick={(e) => { e.stopPropagation(); go(-1); }} aria-label="Previous">‹</button>
          <div className="lb-img" onClick={(e) => e.stopPropagation()}><Image key={cur.src} src={cur.src} alt={cur.alt} fill sizes="92vw" priority /></div>
          <button type="button" className="lb-n lb-next" onClick={(e) => { e.stopPropagation(); go(1); }} aria-label="Next">›</button>
          <p className="lb-cap">{cur.tags.join(" · ")}</p>
        </div>
      )}
    </>
  );
}
