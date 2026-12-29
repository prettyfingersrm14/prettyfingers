import Gallery from "@/components/Gallery";
import Reveal from "@/components/Reveal";
import Testimonials from "@/components/Testimonials";
import Link from "next/link";
import { getGallery, getReviews } from "@/lib/site";

export const revalidate = false;

export const metadata = {
  title: "Portfolio",
  description: "Real nail sets from Pretty Fingers in Gwarinpa, Abuja: French tips, nail art, chrome, acrylic and pedicures.",
  keywords: [
    "nail portfolio Abuja", "nail art designs Abuja", "French nails Abuja", "chrome nails Abuja",
    "ombre nails Abuja", "acrylic nails Abuja", "gel nails Abuja", "nail designs Gwarinpa",
  ],
  alternates: { canonical: "/portfolio" },
};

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
