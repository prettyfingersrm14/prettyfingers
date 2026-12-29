"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import Reveal from "./Reveal";
import { naira } from "@/lib/content";
import type { Category } from "@/lib/catalog";
import { trackAnalyticsOnce } from "@/lib/analytics";

export default function ServiceView({ s, next }: { s: Category; next: { slug: string; name: string } }) {
  const [a, setA] = useState<number | null>(null);
  const label = a === null ? s.tagline : s.subs[a].name;
  useEffect(() => {
    trackAnalyticsOnce(`pf-ga:view_item:${s.slug}`, "view_item", {
      currency: "NGN",
      item_id: s.slug,
      item_name: s.name,
      item_category: s.name,
    });
  }, [s.slug, s.name]);
  return (
    <section className="sv-sec">
      <div className="wrap sv">
        <div className="sv-cover">
          <Image src={s.image} alt={s.alt} fill priority sizes="(min-width: 900px) 44vw, 94vw" className={a === null ? "on" : ""} />
          {s.subs.map((t, i) => <Image key={t.name} src={t.image} alt={`${t.name} example`} fill sizes="(min-width: 900px) 44vw, 94vw" className={a === i ? "on" : ""} />)}
          <span className="chip" key={label}>{label}</span>
        </div>

        <div className="sv-main">
          <Link href="/services" className="back">← All services</Link>
          <p className="kicker">{s.tagline}</p>
          <h1 className="sv-title">{s.name}</h1>
          <p className="lede">{s.body}</p>

          <ul className="svr-list" onMouseLeave={() => setA(null)}>
            {s.subs.map((t, i) => (
              <li key={t.name}>
                <Reveal delay={i * 70}>
                  <article className={`svr ${a === i ? "on" : ""}`} onMouseEnter={() => setA(i)} onFocus={() => setA(i)}>
                    <div className="svr-thumb"><Image src={t.image} alt="" fill sizes="96px" /></div>
                    <div className="svr-body"><h2>{t.name}</h2><p>{t.desc}</p><span className="mins">About {t.mins} min</span></div>
                    <div className="svr-foot">
                      <p className="svr-price">{naira(t.price)}</p>
                      <Link href={`/book?service=${s.slug}&sub=${t.slug}`} className="btn btn-accent btn-sm svr-book">Book <span aria-hidden="true">→</span></Link>
                    </div>
                  </article>
                </Reveal>
              </li>
            ))}
          </ul>

          <p className="muted sv-note">Prices shown are placeholders. {s.id === "home" ? "Home visits add a travel fee based on your area, shown before you pay." : "Final pricing is confirmed at booking."}</p>
          <Link href={`/services/${next.slug}`} className="sv-next"><span>Next service</span><b>{next.name} →</b></Link>
        </div>
      </div>
    </section>
  );
}
