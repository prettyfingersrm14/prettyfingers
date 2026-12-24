"use client";
import Link from "next/link";
import Image from "next/image";
import { useRef, type CSSProperties } from "react";
import Scrub from "./Scrub";
import type { Work } from "@/lib/portfolio";

export default function Reel({ featured }: { featured: Work[] }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (p: number) => {
    const t = track.current;
    if (t) t.style.transform = `translate3d(${-p * Math.max(0, t.scrollWidth - window.innerWidth)}px,0,0)`;
  };
  return (
    <Scrub mode="pin" className="reel" onProgress={move}>
      <div className="reel-pin">
        <div className="reel-track" ref={track}>
          <div className="reel-intro">
            <p className="kicker">Recent work</p>
            <h2 className="h2">Real clients, <em>real sets.</em></h2>
            <p className="lede">A few favourites from the studio chair. Keep scrolling and they'll slide past.</p>
          </div>
          {featured.map((x, i) => (
            <Link href="/portfolio" key={x.src} className="reel-card" style={{ "--o": i % 2 ? "2.5rem" : "-.5rem" } as CSSProperties}>
              <Image src={x.src} alt={x.alt} width={x.w} height={x.h} sizes="(min-width: 900px) 24vw, 62vw" />
              <span className="chip">{x.tags[0]}</span>
            </Link>
          ))}
          <Link href="/portfolio" className="reel-end"><span>See the full portfolio</span><b>→</b></Link>
        </div>
        <div className="bar reel-bar" aria-hidden="true"><i /></div>
      </div>
    </Scrub>
  );
}
