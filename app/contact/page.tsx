import Image from "next/image";
import ContactForm from "@/components/ContactForm";
import Reveal from "@/components/Reveal";
import { getSite } from "@/lib/site";

export const metadata = {
  title: "Contact",
  description: "Contact Pretty Fingers in Gwarinpa, Abuja to ask a question, plan a custom set or arrange a home nail visit.",
  keywords: [
    "contact Pretty Fingers", "nail appointment Abuja", "nail booking Abuja",
    "nail salon Gwarinpa", "home nail appointment Abuja", "book nails Abuja",
  ],
  alternates: { canonical: "/contact" },
};

export const revalidate = false;

export default async function Contact() {
  const site = await getSite();
  const wa = site.whatsapp.replace(/\D/g, "");
  const mapQ = encodeURIComponent(site.address || "");
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${mapQ}`;
  const info: { label: string; value: string; href?: string }[] = [
    { label: "WhatsApp", value: site.whatsapp || "Coming soon", href: wa.length > 7 ? `https://wa.me/${wa}` : undefined },
    { label: "Studio", value: site.address || "Address coming soon", href: site.address ? mapsUrl : undefined },
    { label: "Hours", value: site.hours_text },
    { label: "Instagram", value: site.instagram ? "Follow along" : "Coming soon", href: site.instagram || undefined },
  ];
  return (
    <section className="ct">
      <div className="wrap ct-grid">
        <div className="ct-side">
          <Reveal>
            <p className="kicker">Say hello</p>
            <h1 className="pf-title">Let's talk <em>about your hands.</em></h1>
            <p className="lede">Planning a set for a big day, unsure which service fits, or want a home visit? Write to us. A real person replies.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="ct-photo"><Image src="/images/studio.webp" alt="The Pretty Fingers studio: a white desk, gold lamp and shelves of polish" fill sizes="(min-width: 900px) 40vw, 92vw" /></div>
            {site.address && (
              <div className="ct-map">
                <iframe title="Map showing the Pretty Fingers studio" src={`https://www.google.com/maps?q=${mapQ}&output=embed`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
                <div className="row"><a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-dark btn-sm">Open in Google Maps</a><a href={`https://www.google.com/maps/dir/?api=1&destination=${mapQ}`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">Get directions</a></div>
              </div>
            )}
            <ul className="ct-info">
              {info.map((x) => (
                <li key={x.label}><span>{x.label}</span>{x.href ? <a href={x.href} target="_blank" rel="noopener noreferrer">{x.value}</a> : <b>{x.value}</b>}</li>
              ))}
            </ul>
          </Reveal>
        </div>
        <Reveal delay={80} className="ct-card"><ContactForm /></Reveal>
      </div>
    </section>
  );
}
