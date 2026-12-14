import type { Metadata } from "next";

// Client report pages must never be indexed by search engines.
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
