import type { NextConfig } from "next";

// PREVIEW_EXPORT=1 builds only the single-page clickable prototype as static
// files (see scripts/build-preview.sh). Normal builds are the real app.
const previewExport = process.env.PREVIEW_EXPORT === "1";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // same-origin: report URLs (which contain the secret token) are never sent to other sites,
  // while our own forms still get a proper Origin header for CSRF checks.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // Only our own site may load scripts, styles, images and data. No one can put the
  // site in a frame (clickjacking) or point forms at another site. Next.js needs
  // inline scripts for streaming, so 'unsafe-inline' stays for scripts and styles.
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "manifest-src 'self'",
      "frame-src 'none'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self' https://*.supabase.co https://www.facebook.com",
    ].join("; "),
  },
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
