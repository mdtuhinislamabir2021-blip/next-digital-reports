import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** Let search engines see the public homepage only; keep admin and client reports out. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/r/", "/api/", "/auth/", "/login", "/install", "/preview"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
    host: siteUrl(),
  };
}
