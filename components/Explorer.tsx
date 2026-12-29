"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import type { Category } from "@/lib/catalog";
import { trackAnalyticsEvent } from "@/lib/analytics";

export default function Explorer({ services }: { services: Category[] }) {
  const [id, setId] = useState(services[0].slug);
  const s = services.find((x) => x.slug === id) ?? services[0];
  useEffect(() => {
    document.documentElement.dataset.mood = s.id;
    return () => { delete document.documentElement.dataset.mood; };
  }, [s.id]);
  return (
    <div className="explorer">
      <div className="tabs" role="tablist" aria-label="Choose a service">
        {services.map((x) => (
          <button type="button" key={x.slug} role="tab" aria-selected={x.slug === id} className={x.slug === id ? "on" : ""} onClick={() => {
            setId(x.slug);
            trackAnalyticsEvent("view_item", { currency: "NGN", item_id: x.slug, item_name: x.name, item_category: x.name });
          }}>{x.name}</button>
        ))}
      </div>
      <div className="ex-grid">
        <div className="ex-media">
          {services.map((x) => (
            <Image key={x.slug} src={x.image} alt={x.alt} fill sizes="(min-width: 900px) 55vw, 92vw" className={x.slug === id ? "on" : ""} />
          ))}
        </div>
        <div className="ex-copy" key={s.slug}>
          <p className="kicker">{s.tagline}</p>
          <h3>{s.name}</h3>
          <p className="lede">{s.body}</p>
          <ul className="subs" aria-label={`${s.name} options`}>{s.subs.map((t) => <li key={t.name}>{t.name}</li>)}</ul>
          <p className="best"><b>Lovely for</b> {s.bestFor}</p>
          <div className="row"><Link href={`/services/${s.slug}`} className="btn btn-accent">View sub-services</Link><Link href={`/book?service=${s.slug}`} className="btn btn-ghost">Book service</Link></div>
        </div>
      </div>
    </div>
  );
}
