import type { Metadata } from "next";

// Client report pages must never be indexed by search engines.
// They use their own app manifest, so an installed report opens the client's own link.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
  manifest: "/r/manifest.webmanifest",
  appleWebApp: { capable: true, title: "রিপোর্ট", statusBarStyle: "black-translucent" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
