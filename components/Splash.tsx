"use client";
import { useEffect, useState } from "react";

// Deterministic "random" so the server and browser draw the same glitter.
const R = (i: number, n: number) => { const x = Math.sin(i * 97.13 + n * 31.7) * 10000; return x - Math.floor(x); };
const SPARKS = Array.from({ length: 72 }, (_, i) => ({ x: R(i, 1) * 100, y: R(i, 2) * 100, s: 2 + R(i, 3) * 6, d: R(i, 4) * 3.2, t: 2 + R(i, 5) * 2.6 }));

/** Full-screen intro shown once per visit while the site loads: gold lettering on black, hand-and-P emblem, falling glitter. */
export default function Splash() {
  const [done, setDone] = useState(false);
  const [gone, setGone] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    if (document.documentElement.dataset.splash === "off") { setGone(true); return; }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const minMs = reduce ? 1300 : 2700, maxMs = 5200, t0 = performance.now();
    let finished = false;
    const finish = () => { if (finished) return; finished = true; setDone(true); setTimeout(() => setGone(true), 800); };
    const ready = () => setTimeout(finish, Math.max(0, minMs - (performance.now() - t0)));
    if (document.readyState === "complete") ready(); else window.addEventListener("load", ready, { once: true });
    const cap = setTimeout(finish, maxMs); // never hold visitors up if something is slow
    return () => clearTimeout(cap);
  }, []);
  if (gone) return null;
  return (
    <div className={`splash ${done ? "done" : ""}`} role="img" aria-label="Pretty Fingers nailed it">
      <div className="sparks" aria-hidden="true">{mounted && SPARKS.map((p, i) => <i key={i} style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.s, height: p.s, animationDelay: `${p.d}s`, animationDuration: `${p.t}s` }} />)}</div>
      <svg className="splash-art" viewBox="0 0 600 600" aria-hidden="true">
        <defs>
          <linearGradient id="spGold" x1="0" y1="0" x2="1" y2="0.6">
            <stop offset="0" stopColor="#f7d98c" /><stop offset=".5" stopColor="#e0a53f" /><stop offset="1" stopColor="#fbe7ae" />
            <animateTransform attributeName="gradientTransform" type="translate" from="-1 0" to="1 0" dur="2.6s" repeatCount="indefinite" />
          </linearGradient>
          <radialGradient id="spGlow"><stop offset="0" stopColor="#f5c76a" stopOpacity=".55" /><stop offset="1" stopColor="#f5c76a" stopOpacity="0" /></radialGradient>
          <path id="spTop" d="M 78 300 A 222 222 0 0 1 522 300" fill="none" />
          <path id="spBot" d="M 102 300 A 198 198 0 0 0 498 300" fill="none" />
        </defs>
        <circle className="sp-glow" cx="300" cy="300" r="130" fill="url(#spGlow)" />
        <circle className="sp-ring" cx="300" cy="300" r="118" fill="none" stroke="#e0a53f" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round" />
        <text className="sp-arc sp-t1" fill="url(#spGold)" stroke="#7a4a12" strokeWidth=".9"><textPath href="#spTop" startOffset="50%" textAnchor="middle">PRETTY FINGERS</textPath></text>
        <text className="sp-arc sp-t2" fill="url(#spGold)" stroke="#7a4a12" strokeWidth=".9"><textPath href="#spBot" startOffset="50%" textAnchor="middle">NAILED IT</textPath></text>
        <image className="sp-emblem" href="/logo.png" x="208" y="205" width="184" height="190" />
      </svg>
      <div className="splash-bar" aria-hidden="true"><i /></div>
    </div>
  );
}
