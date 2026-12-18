import type { Metadata } from "next";
import { HomeScreen } from "@/screens/HomeScreen";
import { siteUrl } from "@/lib/site";

const title = "Next Digital | ডিজিটাল মার্কেটিং এজেন্সি";
const description =
  "Next Digital একটি ডিজিটাল মার্কেটিং এজেন্সি: Facebook বিজ্ঞাপন, গ্রাফিক্স ডিজাইন, ওয়েব ডেভেলপমেন্ট, ওয়েব অ্যাপ ডেভেলপমেন্ট ও কন্টেন্ট সার্ভিস। বিজ্ঞাপনের খরচ ও ফলাফল দেখুন নিজস্ব রিপোর্ট লিংকে।";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  metadataBase: new URL(siteUrl()),
  openGraph: { type: "website", url: "/", siteName: "Next Digital", title, description, locale: "bn_BD", images: [{ url: "/brand/next-digital-logo.png", width: 1111, height: 254, alt: "Next Digital" }] },
  robots: { index: true, follow: true },
};

export default function Page() {
  return <HomeScreen />;
}
