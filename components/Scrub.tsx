"use client";
import { useEffect, useRef, type ReactNode, type CSSProperties } from "react";

type Mode = "through" | "exit" | "pin";
const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Writes scroll progress (0..1) to the CSS variable --p on its element. Children animate with it in CSS.
 *  through: 0 as it enters the viewport, 1 as it leaves. exit: 0 at top of page, 1 once scrolled past.
 *  pin: progress through a tall section that contains a sticky child. */
export default function Scrub({ mode = "through", className = "", style, children, onProgress }: {
  mode?: Mode; className?: string; style?: CSSProperties; children: ReactNode; onProgress?: (p: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const cb = useRef(onProgress);
  cb.current = onProgress;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0, visible = true;
    const calc = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), vh = window.innerHeight;
      const p = mode === "exit" ? clamp(-r.top / r.height)
        : mode === "pin" ? clamp(-r.top / Math.max(1, r.height - vh))
        : clamp((vh - r.top) / (vh + r.height));
      el.style.setProperty("--p", p.toFixed(4));
      cb.current?.(p);
    };
    const tick = () => { if (!raf && visible) raf = requestAnimationFrame(calc); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) tick(); }, { rootMargin: "25% 0px" });
    io.observe(el);
    window.addEventListener("scroll", tick, { passive: true });
    window.addEventListener("resize", tick);
    calc();
    return () => { io.disconnect(); window.removeEventListener("scroll", tick); window.removeEventListener("resize", tick); if (raf) cancelAnimationFrame(raf); };
  }, [mode]);

  return <div ref={ref} className={className} style={style}>{children}</div>;
}
