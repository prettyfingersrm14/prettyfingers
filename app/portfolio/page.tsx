import Gallery from "@/components/Gallery";
import Reveal from "@/components/Reveal";
import Testimonials from "@/components/Testimonials";
import Link from "next/link";
import { getGallery, getReviews } from "@/lib/site";

export const revalidate = 60;

export const metadata = { title: "Portfolio", description: "Real sets from the Pretty Fingers studio: French tips, nail art, chrome and pedicures." };

export default async function Portfolio() {
  const [works, reviews] = await Promise.all([getGallery(), getReviews()]);
  return (
    <>
      <section className="pf-head">
        <div className="wrap">
          <Reveal>
            <p className="kicker">The portfolio</p>
            <h1 className="pf-title">Every set tells <em>a small story.</em></h1>
            <p className="lede">Straight from the studio chair: sharp French lines, hand-painted details, chrome that catches the light. Tap any photo to look closer.</p>
          </Reveal>
        </div>
      </section>
      <section className="pf-body"><div className="wrap"><Gallery works={works} /></div></section>
      <section className="pf-rev"><div className="wrap">
        <Reveal><p className="kicker">Kind words</p><h2 className="h2">What clients say.</h2></Reveal>
        <Testimonials reviews={reviews} variant="light" />
        <p className="muted" style={{ marginTop: "1.4rem" }}>Had an appointment? <Link href="/account" className="text-link">Share your experience from your account.</Link></p>
      </div></section>
    </>
  );
}
