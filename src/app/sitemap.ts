import type { MetadataRoute } from "next";
import { SERVICES } from "@/lib/services";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl()}/`, changeFrequency: "monthly", priority: 1 },
    ...SERVICES.map((s) => ({ url: `${siteUrl()}/services/${s.slug}`, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
