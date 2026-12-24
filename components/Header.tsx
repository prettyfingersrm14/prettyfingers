"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useEffect, useState } from "react";
import { createBrowser } from "@/lib/supabase/browser";

const links = [{ href: "/services", label: "Services" }, { href: "/portfolio", label: "Portfolio" }, { href: "/about", label: "The artist" }, { href: "/contact", label: "Contact" }];

export default function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    const sb = createBrowser();
    sb.auth.getUser().then(({ data }) => setSignedIn(!!data.user));
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSignedIn(!!s?.user));
    return () => data.subscription.unsubscribe();
  }, []);
  if (pathname.startsWith("/admin")) return null;
  return (
    <header className="hdr">
      <div className="hdr-pill">
        <Link href="/" className="brand" onClick={() => setOpen(false)} aria-label="Pretty Fingers, home">
          <Image src="/logo.png" alt="" width={34} height={35} priority />
          <span>Pretty Fingers</span>
        </Link>
        <nav className="hdr-nav" aria-label="Main">
          {links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
        </nav>
        <div className="hdr-auth">
          {signedIn ? <Link href="/account" className="hdr-link">My account</Link> : <><Link href="/login" className="hdr-link">Sign in</Link><Link href="/signup" className="btn btn-ghost btn-sm hdr-signup">Sign up</Link></>}
        </div>
        <Link href="/book" className="btn btn-dark btn-sm hdr-cta">Reserve</Link>
        <button className="burger" aria-expanded={open} aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
      <nav className={`sheet ${open ? "open" : ""}`} aria-label="Mobile">
        {links.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>)}
        {signedIn ? <Link href="/account" onClick={() => setOpen(false)}>My account</Link> : <><Link href="/login" onClick={() => setOpen(false)}>Sign in</Link><Link href="/signup" onClick={() => setOpen(false)}>Create account</Link></>}
        <Link href="/book" className="btn btn-dark" onClick={() => setOpen(false)}>Reserve your time</Link>
      </nav>
    </header>
  );
}
