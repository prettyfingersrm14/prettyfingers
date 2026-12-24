"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createBrowser } from "@/lib/supabase/browser";

const items = [["/admin", "Overview"], ["/admin/bookings", "Bookings"], ["/admin/services", "Services"], ["/admin/areas", "Home-visit areas"], ["/admin/availability", "Hours & settings"], ["/admin/payments", "Payments"], ["/admin/customers", "Customers"], ["/admin/offline", "Offline orders"], ["/admin/mailing", "Mailing"], ["/admin/rewards", "Rewards"], ["/admin/reviews", "Reviews"], ["/admin/promotions", "Promotions"], ["/admin/portfolio", "Portfolio"], ["/admin/reports", "Reports & backups"]];

const Brand = () => <span className="adm-logo"><Image src="/logo.png" alt="" width={34} height={35} /><span>Pretty Fingers<small>Dashboard</small></span></span>;

/** Sidebar on desktop; on phones a top bar with a menu button that slides the sidebar in. */
export default function AdminNav({ badges }: { badges: Record<string, number> }) {
  const path = usePathname(), router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <>
      <header className="adm-top">
        <button type="button" className="adm-burger" aria-expanded={open} aria-controls="adm-side" aria-label="Open menu" onClick={() => setOpen(!open)}><i /><i /><i /></button>
        <Brand />
      </header>
      {open && <button type="button" className="adm-scrim" aria-label="Close menu" onClick={() => setOpen(false)} />}
      <aside id="adm-side" className={`adm-side ${open ? "open" : ""}`}>
        <Link href="/admin" className="adm-brand-d"><Brand /></Link>
        <nav className="adm-nav" aria-label="Dashboard">
          {items.map(([href, label]) => (
            <Link key={href} href={href} className={path === href || (href !== "/admin" && path.startsWith(href)) ? "on" : ""}>{label}{badges[href] ? <span className="adm-badge">{badges[href]}</span> : null}</Link>
          ))}
        </nav>
        <div className="adm-foot">
          <Link href="/" className="adm-out">← View site</Link>
          <button type="button" className="adm-out" onClick={async () => { await createBrowser().auth.signOut(); router.replace("/login"); router.refresh(); }}>Sign out</button>
        </div>
      </aside>
    </>
  );
}
