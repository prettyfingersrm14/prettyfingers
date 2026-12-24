import Link from "next/link";
import Image from "next/image";
import { getSite } from "@/lib/site";

export default async function Footer() {
  const s = await getSite();
  const social = [["Instagram", s.instagram], ["Facebook", s.facebook], ["TikTok", s.tiktok]].filter(([, u]) => u);
  return (
    <footer className="ftr">
      <div className="wrap ftr-card">
        <div>
          <Image src="/logo.png" alt="" width={44} height={45} />
          <p className="ftr-brand">Pretty Fingers</p>
          <p className="muted">Pretty Fingers nailed it. In the studio or at your place.{s.address ? <><br /><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address)}`} target="_blank" rel="noopener noreferrer" className="maplink">{s.address}</a></> : null}</p>
        </div>
        <nav aria-label="Footer" className="ftr-links">
          <Link href="/book">Reserve</Link><Link href="/services">Services</Link><Link href="/portfolio">Portfolio</Link><Link href="/about">The artist</Link><Link href="/contact">Contact</Link><Link href="/account">My account</Link>
          <Link href="/policy">Booking policy</Link><Link href="/terms">Terms</Link><Link href="/privacy">Privacy</Link>
          {social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer">{n}</a>)}
        </nav>
        <p className="muted ftr-base">© {new Date().getFullYear()} Pretty Fingers</p>
      </div>
    </footer>
  );
}
