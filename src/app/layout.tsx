import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import { NavProvider } from "@/lib/nav/NavContext";
import "./globals.css";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Next Digital Reports",
  description: "Facebook Ads client reporting by Next Digital",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <NavProvider mode="app">{children}</NavProvider>
      </body>
    </html>
  );
}
