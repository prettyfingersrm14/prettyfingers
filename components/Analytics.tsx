"use client";
import Script from "next/script";
import { useEffect, useState } from "react";

const GA = process.env.NEXT_PUBLIC_GA_ID, PX = process.env.NEXT_PUBLIC_META_PIXEL_ID;

/** Loads Google Analytics and Meta Pixel only after the visitor accepts. Renders nothing if no IDs are set. */
export default function Analytics() {
  const [c, setC] = useState<string | null>(null);
  useEffect(() => { setC(localStorage.getItem("pf-consent") ?? ""); }, []);
  if ((!GA && !PX) || c === null) return null;
  const set = (v: string) => { localStorage.setItem("pf-consent", v); setC(v); };
  return (
    <>
      {c === "" && (
        <div className="consent" role="dialog" aria-label="Cookie preferences">
          <p>We use cookies to understand how the site is used and to measure our adverts. <a href="/privacy">Privacy</a></p>
          <div><button type="button" className="btn btn-dark btn-sm" onClick={() => set("yes")}>Accept</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => set("no")}>No thanks</button></div>
        </div>
      )}
      {c === "yes" && GA && <>
        <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA}`} strategy="afterInteractive" />
        <Script id="ga4" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${GA}');`}</Script>
      </>}
      {c === "yes" && PX && <Script id="meta-pixel" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${PX}');fbq('track','PageView');`}</Script>}
    </>
  );
}
