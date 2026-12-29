import type { Metadata, Viewport } from "next";
import { Montserrat, Cinzel } from "next/font/google";
import Splash from "@/components/Splash";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import Whatsapp from "@/components/Whatsapp";
import Analytics from "@/components/Analytics";
import { getSite } from "@/lib/site";
import { publicSiteUrl } from "@/lib/site-url";

export const revalidate = false;
import "./globals.css";

const font = Montserrat({ subsets: ["latin"], style: ["normal", "italic"], variable: "--f-body", display: "swap" });
const splashFont = Cinzel({ subsets: ["latin"], weight: ["600", "700"], variable: "--f-splash", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(publicSiteUrl()),
  title: { default: "Pretty Fingers | Nailed it", template: "%s | Pretty Fingers" },
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: "Pretty Fingers", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og.jpg"] },
  robots: { index: true, follow: true },
  icons: {
    icon: [{ url: "/logo.png", type: "image/png", sizes: "420x433" }],
    apple: [{ url: "/logo.png", type: "image/png", sizes: "420x433" }],
  },
  description: "Pretty Fingers is a nail salon and home nail service in Gwarinpa, Abuja, offering manicures, gel nails, acrylic nails, nail art and pedicures.",
  keywords: [
    "Pretty Fingers", "Pretty Fingers Abuja", "Pretty Fingers Gwarinpa",
    "nail salon Abuja", "nail studio Abuja", "nail technician Abuja", "nail artist Abuja",
    "manicure Abuja", "gel nails Abuja", "acrylic nails Abuja", "nail art Abuja",
    "pedicure Abuja", "nails Gwarinpa", "nail salon Gwarinpa", "nail technician Gwarinpa",
    "mobile nail technician Abuja", "nail service at home Abuja", "book nails Abuja",
  ],
};
export const viewport: Viewport = { themeColor: "#fffdf9", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  const canonicalBase = publicSiteUrl();
  const ld = { "@context": "https://schema.org", "@type": "HealthAndBeautyBusiness", name: "Pretty Fingers", url: canonicalBase, image: `${canonicalBase}/og.jpg`, telephone: site.phone || undefined, address: site.address ? { "@type": "PostalAddress", streetAddress: site.address, addressCountry: "NG" } : undefined, openingHours: "Mo-Sa 09:00-18:00", sameAs: [site.instagram, site.facebook, site.tiktok].filter(Boolean) };
  return (
    <html lang="en" className={`${font.variable} ${splashFont.variable}`} suppressHydrationWarning>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        <script dangerouslySetInnerHTML={{ __html: `try{if(/^\\/(admin|account|book\\/done)/.test(location.pathname))document.documentElement.dataset.splash="off"}catch(e){}` }} />
        <Splash />
        <noscript><style>{".splash{display:none!important}"}</style></noscript>
        <Header /><main>{children}</main><Footer /><Whatsapp number={site.whatsapp} /><Analytics />
      </body>
    </html>
  );
}
