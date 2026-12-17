import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Manrope } from "next/font/google";
import { NavProvider } from "@/lib/nav/NavContext";
import { AppSplash } from "@/components/AppSplash";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
// Bangla text. Manrope has no Bangla letters, so the browser falls back to this one.
const hind = Hind_Siliguri({ variable: "--font-bangla", subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"] });

export const metadata: Metadata = {
  title: "Next Digital Reports",
  description: "Next Digital-এর Facebook বিজ্ঞাপনের ক্লায়েন্ট রিপোর্ট",
  applicationName: "Next Digital Reports",
  appleWebApp: { capable: true, title: "Next Digital", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#0B0F14" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn" className={`${manrope.variable} ${hind.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <AppSplash />
        <NavProvider mode="app">{children}</NavProvider>
      </body>
    </html>
  );
}
