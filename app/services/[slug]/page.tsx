import { notFound } from "next/navigation";
import { getCatalog } from "@/lib/catalog";
import { services as seed } from "@/lib/content";

export const revalidate = 60;
import ServiceView from "@/components/ServiceView";

export function generateStaticParams() { return seed.map((s) => ({ slug: s.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const s = (await getCatalog()).find((x) => x.slug === slug);
  return { title: s ? s.name : "Services", description: s?.body };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const services = await getCatalog();
  const i = services.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const s = services[i], next = services[(i + 1) % services.length];
  return <div className={`m-${s.id}`}><ServiceView s={s} next={{ slug: next.slug, name: next.name }} /></div>;
}
