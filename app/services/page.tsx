import Image from "next/image";
import Link from "next/link";
import { getCatalog } from "@/lib/catalog";

export const revalidate = false;

export const metadata = {
  title: "Services",
  description: "Explore manicure, gel, acrylic, nail art, pedicure and home-visit services from Pretty Fingers.",
  keywords: [
    "nail services Abuja", "manicure Abuja", "gel nails Abuja", "acrylic nails Abuja",
    "nail art Abuja", "pedicure Abuja", "home nail service Abuja", "nails Gwarinpa",
  ],
  alternates: { canonical: "/services" },
};

export default async function ServicesPage() {
  const services = await getCatalog();
  return (
    <section className="section stub">
      <div className="wrap">
        <h1 className="h2">Services</h1>
        <p className="lede">Six ways to look after your hands and feet. Open one to see everything inside it.</p>
        <div className="svc-grid">
          {services.map((s) => (
            <article className="svc-card" id={s.slug} key={s.id}>
              <div className="svc-img"><Image src={s.image} alt={s.alt} fill sizes="(min-width: 900px) 30vw, 92vw" /></div>
              <div className="svc-body"><h2>{s.name}</h2><ul className="subs">{s.subs.map((t) => <li key={t.name}>{t.name}</li>)}</ul><Link href={`/services/${s.slug}`} className="btn btn-dark btn-sm">View sub-services</Link></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
