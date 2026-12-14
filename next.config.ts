import type { NextConfig } from "next";

// PREVIEW_EXPORT=1 builds only the single-page clickable prototype as static
// files (see scripts/build-preview.sh). Normal builds are the real app.
const previewExport = process.env.PREVIEW_EXPORT === "1";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
  },
};

const nextConfig: NextConfig = previewExport
  ? { output: "export", images: { unoptimized: true }, turbopack }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      poweredByHeader: false,
      async headers() {
        return [{ source: "/:path*", headers: securityHeaders }];
      },
      turbopack,
    };

export default nextConfig;
