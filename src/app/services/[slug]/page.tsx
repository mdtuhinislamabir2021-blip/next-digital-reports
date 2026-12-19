import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SERVICES, serviceBySlug } from "@/lib/services";
import { siteUrl } from "@/lib/site";
import { ServiceScreen } from "@/screens/ServiceScreen";

export function generateStaticParams() {
  return SERVICES.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = serviceBySlug((await params).slug);
  if (!s) return {};
  const title = `${s.title} | Next Digital`;
  return {
    title,
    description: s.seo,
    alternates: { canonical: `/services/${s.slug}` },
    metadataBase: new URL(siteUrl()),
    openGraph: { type: "website", url: `/services/${s.slug}`, siteName: "Next Digital", title, description: s.seo, locale: "bn_BD", images: [{ url: "/brand/next-digital-logo.png", width: 1111, height: 254, alt: "Next Digital" }] },
    robots: { index: true, follow: true },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const s = serviceBySlug((await params).slug);
  if (!s) notFound();
  return <ServiceScreen service={s} />;
}
