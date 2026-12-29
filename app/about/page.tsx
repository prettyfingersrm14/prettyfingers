import Image from "next/image";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import Scrub from "@/components/Scrub";
import { getSite } from "@/lib/site";

export const metadata = {
  title: "Meet Rosemary",
  description: "Meet Rosemary, the nail technician and creative mind behind Pretty Fingers in Gwarinpa, Abuja.",
  keywords: [
    "Rosemary nail technician Abuja", "Pretty Fingers Rosemary", "nail artist Abuja",
    "nail technician Gwarinpa", "nail artist Gwarinpa", "Pretty Fingers nail technician",
  ],
  alternates: { canonical: "/about" },
};
export const revalidate = false;

const values = [
  { t: "Patient", d: "Every step matters, from preparation to the smallest finishing detail, and none of them is rushed." },
  { t: "Detailed", d: "Shape, length, design and finish are considered for your hands, not copied from a template." },
  { t: "Caring", d: "The goal is simple: you leave happy, confident and excited about your nails." },
];

export default async function About() {
  const s = await getSite();
  const first = (s.owner_name || "Rosemary").split(" ")[0];
  const paras = (s.owner_story || "").split(/\n{2,}/).filter(Boolean);
  const quote = paras.length && /never just about/i.test(paras[paras.length - 1]) ? paras.pop() : "";
  return (
    <>
      <section className="ab-hero">
        <div className="wrap ab-grid">
          <Reveal className="ab-copy">
            <p className="kicker">The artist</p>
            <h1 className="pf-title">Meet <em>{first},</em> the creative mind behind Pretty Fingers.</h1>
            <p className="lede">{s.owner_bio}</p>
            <div className="ab-stats"><div><b>4+</b><span>years of experience</span></div><div><b>200+</b><span>clients served</span></div><div><b>Abuja</b><span>based</span></div></div>
            <div className="row"><Link href="/book" className="btn btn-dark">Book with {first}</Link><Link href="/portfolio" className="btn btn-ghost">See the work</Link></div>
          </Reveal>
          <Scrub className="ab-photo">
            <div className="par" style={{ "--amt": "-60px" } as React.CSSProperties}>
              <Image src={s.owner_photo_url || "/images/rosemary-hd.webp"} alt={`${s.owner_name || "Rosemary"}, ${s.owner_title}`} fill priority quality={82} sizes="(min-width: 900px) 50vw, 100vw" style={{ objectPosition: "50% 22%" }} />
            </div>
          </Scrub>
        </div>
      </section>

      <section className="section">
        <div className="wrap narrow">
          <Reveal><p className="kicker">{s.owner_title}</p><h2 className="h2">Her story, <em>in her words.</em></h2></Reveal>
          {paras.map((p, i) => <Reveal key={i} delay={Math.min(i, 3) * 60}><p className="ab-story">{p}</p></Reveal>)}
        </div>
      </section>

      {quote && <section className="ab-quote"><div className="wrap narrow"><Reveal><blockquote>{quote}</blockquote></Reveal></div></section>}

      <section className="band">
        <div className="wrap">
          <Reveal className="head"><p className="kicker">What guides the work</p><h2 className="h2">Three <em>promises.</em></h2></Reveal>
          <div className="vals">{values.map((v, i) => <Reveal key={v.t} delay={i * 90}><div className="val"><h3>{v.t}</h3><p>{v.d}</p></div></Reveal>)}</div>
        </div>
      </section>
    </>
  );
}
