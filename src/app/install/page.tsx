import type { Metadata } from "next";
import { InstallScreen } from "@/screens/InstallScreen";

export const metadata: Metadata = {
  title: "অ্যাপ ইনস্টল করুন · Next Digital",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <InstallScreen />;
}
