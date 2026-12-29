import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { services as seed } from "@/lib/content";

export const revalidate = false;
import ServiceView from "@/components/ServiceView";

export function generateStaticParams() { return seed.map((s) => ({ slug: s.slug })); }

const keywords: Record<string, string[]> = {
  manicure: ["manicure Abuja", "classic manicure Abuja", "spa manicure Abuja", "French tips Abuja", "nail repair Abuja", "manicure Gwarinpa"],
  gel: ["gel nails Abuja", "gel polish Abuja", "builder gel Abuja", "gel overlay Abuja", "gel manicure Abuja", "gel nails Gwarinpa"],
  acrylic: ["acrylic nails Abuja", "acrylic full set Abuja", "acrylic infill Abuja", "ombre nails Abuja", "chrome nails Abuja", "acrylic nails Gwarinpa"],
  "nail-art": ["nail art Abuja", "nail artist Abuja", "hand-painted nails Abuja", "gold line nail art Abuja", "pressed flower nails Abuja", "nail art Gwarinpa"],
  pedicure: ["pedicure Abuja", "spa pedicure Abuja", "gel pedicure Abuja", "callus care Abuja", "pedicure Gwarinpa"],
  home: ["nail service at home Abuja", "mobile nail technician Abuja", "home manicure Abuja", "home gel nails Abuja", "home acrylic nails Abuja", "nails at home Abuja"],
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = (await getCatalog()).find((x) => x.slug === slug);
  return {
    title: s ? s.name : "Services",
    description: s ? `${s.body} Book ${s.name.toLowerCase()} in Gwarinpa, Abuja with Pretty Fingers.` : undefined,
    keywords: s ? keywords[slug] : undefined,
    alternates: s ? { canonical: `/services/${slug}` } : undefined,
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const services = await getCatalog();
  const i = services.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const s = services[i], next = services[(i + 1) % services.length];
  return <div className={`m-${s.id}`}><ServiceView s={s} next={{ slug: next.slug, name: next.name }} /></div>;
}
