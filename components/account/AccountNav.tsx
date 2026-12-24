"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createBrowser } from "@/lib/supabase/browser";

const I = (d: string) => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const items = [
  { href: "/account", label: "Overview", icon: I("M3 11l9-8 9 8M5 10v10h14V10") },
  { href: "/account/appointments", label: "Appointments", icon: I("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4") },
  { href: "/account/reviews", label: "Reviews", icon: I("M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z") },
  { href: "/account/rewards", label: "Rewards", icon: I("M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7c-2 0-4-1-4-3s3-2 4 1c1-3 4-3 4-1s-2 3-4 3z") },
  { href: "/account/profile", label: "Profile", icon: I("M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0") },
];

export default function AccountNav() {
  const path = usePathname(), router = useRouter();
  const on = (h: string) => (h === "/account" ? path === h : path.startsWith(h));
  return (
    <nav className="acct-nav" aria-label="Account">
      {items.map((i) => <Link key={i.href} href={i.href} className={on(i.href) ? "on" : ""}>{i.icon}<span>{i.label}</span></Link>)}
      <button type="button" className="acct-out" onClick={async () => { await createBrowser().auth.signOut(); router.replace("/"); router.refresh(); }}>{I("M9 4H5v16h4M16 8l4 4-4 4M20 12H9")}<span>Sign out</span></button>
    </nav>
  );
}
