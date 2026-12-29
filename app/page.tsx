import Link from "next/link";
import Image from "next/image";
import Hero from "@/components/Hero";
import Statement from "@/components/Statement";
import Explorer from "@/components/Explorer";
import Ritual from "@/components/Ritual";
import Reel from "@/components/Reel";
import Scrub from "@/components/Scrub";
import Reveal from "@/components/Reveal";
import Testimonials from "@/components/Testimonials";
import { getSite } from "@/lib/site";
import { getGallery, getReviews } from "@/lib/site";
import { getCatalog } from "@/lib/catalog";

export const revalidate = false;

export default async function Home() {
  const [catalog, works, reviews, site] = await Promise.all([getCatalog(), getGallery(), getReviews(), getSite()]);
  return (
    <>
      <Hero />
      <Statement />

      <section className="band" id="services">
        <div className="wrap">
          <Reveal className="head"><p className="kicker">What we do</p><h2 className="h2">Start with a feeling, <em>we'll find the set.</em></h2><p className="lede">Tap through the services and watch the whole page change mood with you.</p></Reveal>
          <Reveal delay={80}><Explorer services={catalog} /></Reveal>
        </div>
      </section>

      <Ritual />

      <section className="section">
        <div className="wrap">
          <Scrub className="split-card">
            <div className="split-img"><div className="par" style={{ "--amt": "-90px" } as React.CSSProperties}><Image src="/images/svc-home.webp" alt="A manicurist painting a client's nails on a sunlit sofa" fill sizes="(min-width: 900px) 50vw, 94vw" /></div></div>
            <div className="split-copy">
              <Reveal>
                <p className="kicker">Home visits</p>
                <h2 className="h2">The studio, <em>at your sofa.</em></h2>
                <p className="lede">Some weeks the best appointment is the one you don't have to travel to. We arrive with the kit, the lamp and the calm. You stay exactly where you are.</p>
                <ul className="ticks"><li>Your space, your schedule</li><li>Travel fee shown before you commit</li><li>The same finish as the studio</li></ul>
                <Link href="/book?service=home" className="btn btn-dark">Book a home visit</Link>
              </Reveal>
            </div>
          </Scrub>
        </div>
      </section>

      <Reel featured={works.filter((w) => w.featured)} />

      <section className="section tight">
        <div className="wrap">
          <Reveal>
            <div className="meet">
              <div className="meet-img"><Image src={site.owner_photo_url || "/images/rosemary-hd.webp"} alt={`${site.owner_name || "Rosemary"}, the nail technician behind Pretty Fingers`} fill quality={82} sizes="(min-width: 900px) 46vw, 96vw" style={{ objectPosition: "50% 22%" }} /></div>
              <div className="meet-copy">
                <p className="kicker">Meet your nail technician</p>
                <h2 className="h2">Hi, I'm <em>{(site.owner_name || "Rosemary").split(" ")[0]}.</em></h2>
                <p className="lede">{site.owner_bio} For me, it's never just about the finished set. It's about the care, patience and artistry behind every detail.</p>
                <div className="row"><Link href="/about" className="btn btn-dark">Read my story</Link><Link href="/book" className="btn btn-ghost">Book with me</Link></div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="dark">
        <div className="wrap dark-grid">
          <Scrub className="dark-img"><div className="par" style={{ "--amt": "-70px" } as React.CSSProperties}><Image src="/images/hero-jewel.webp" alt="Hands framing a face with long burgundy stiletto nails and gold foil" fill sizes="(min-width: 900px) 46vw, 94vw" /></div></Scrub>
          <div>
            <Reveal><p className="kicker">Kind words</p><h2 className="h2">Seen it, <em>loved it,</em> came back.</h2></Reveal>
            <Testimonials reviews={reviews} />
            <p className="tm-cta">Been to see us? <Link href="/account/reviews">Share your own review</Link></p>
          </div>
        </div>
      </section>

      <Scrub className="cta">
        <div className="par cta-bg" style={{ "--amt": "-110px" } as React.CSSProperties}><Image src="/images/texture-gold.webp" alt="" fill sizes="100vw" /></div>
        <div className="wrap cta-grid">
          <Reveal className="cta-copy">
            <h2 className="h2">Some things are worth <em>putting in the diary.</em></h2>
            <p className="lede">Choose your service, pick a time that suits your week, and arrive to a set you'll keep admiring.</p>
            <div className="row"><Link href="/book" className="btn btn-dark">Reserve your time</Link><Link href="/contact" className="btn btn-ghost">Ask us anything</Link></div>
          </Reveal>
          <Reveal className="cta-img" delay={100}><Image src="/images/client-hands.webp" alt="Hands holding a gift box with a champagne ribbon, with soft nude almond nails" fill sizes="(min-width: 900px) 36vw, 80vw" /></Reveal>
        </div>
      </Scrub>
    </>
  );
}
