"use client";

import { useEffect } from "react";
import { Share, Smartphone } from "lucide-react";
import { BrandStripe } from "@/components/Brand";
import { InstallAppButton } from "@/components/InstallAppButton";
import { Logo } from "@/components/ui/Logo";

/**
 * /install: one link the admin can open on a phone to install the dashboard.
 * Android/Chrome get the browser's own install dialog from the button.
 * iPhone has no such dialog, so the steps are shown right on the page.
 * Opened from the installed app itself, it goes straight to the dashboard.
 */
export function InstallScreen() {
  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (standalone) window.location.replace("/admin");
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <BrandStripe />
      <header className="border-b border-brand/20 bg-ink-950">
        <div className="mx-auto flex h-16 max-w-xl items-center px-5"><Logo /></div>
      </header>
      <main className="mx-auto w-full max-w-xl flex-1 space-y-6 px-5 py-8">
        <div className="text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand/15"><Smartphone className="h-8 w-8 text-brand" /></span>
          <h1 className="mt-4 text-2xl font-extrabold text-white">Next Digital অ্যাপ ইনস্টল করুন</h1>
          <p className="mt-2 text-sm text-zinc-400">ফোনের হোম স্ক্রিনে আইকন থাকবে। একবার লগইন করলে পরে আর লাগবে না।</p>
        </div>

        <InstallAppButton variant="card" title="এক চাপে ইনস্টল করুন" text="Android বা কম্পিউটারের Chrome-এ নিচের বাটনে চাপলেই ইনস্টল হবে।" />

        <section className="rounded-2xl border border-white/10 bg-ink-800 p-5 text-sm text-zinc-200">
          <h2 className="text-base font-bold text-white">iPhone হলে</h2>
          <p className="mt-2 rounded-lg bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-300">
            WhatsApp, Claude বা অন্য কোনো অ্যাপের ভেতর থেকে খুললে আগে <b>Safari</b>-তে খুলুন
            (কোণার <b>Safari</b> / <b>Open in Safari</b> বাটন, অথবা লিংক কপি করে Safari-তে পেস্ট করুন)।
          </p>
          <ol className="mt-3 list-decimal space-y-2 pl-5 leading-relaxed">
            <li>Safari-র নিচে <b>•••</b> (তিন ডট) চাপুন, তারপর <Share className="inline h-4 w-4 align-text-bottom" /> <b>Share</b> চাপুন। পুরোনো iPhone-এ সরাসরি নিচের <Share className="inline h-4 w-4 align-text-bottom" /> বাটন।</li>
            <li>নিচে স্ক্রল করে <b>Add to Home Screen</b> চাপুন। না পেলে <b>View More</b> চাপুন।</li>
            <li><b>Open as Web App</b> চালু রেখে উপরে ডান দিকে <b>Add</b> চাপুন।</li>
          </ol>
        </section>

        <section className="rounded-2xl border border-white/10 bg-ink-800 p-5 text-sm text-zinc-200">
          <h2 className="text-base font-bold text-white">Android হলে</h2>
          <p className="mt-2 leading-relaxed">উপরের লাল <b>অ্যাপ হিসেবে ইনস্টল করুন</b> বাটনে চাপুন, তারপর <b>Install</b>। বাটন না দেখলে Chrome-এর উপরে ডান কোণার <b>⋮</b> মেনু থেকে <b>Install app</b> বা <b>Add to Home screen</b> চাপুন।</p>
        </section>

        <a href="/admin" className="block text-center text-sm text-zinc-400 underline-offset-4 hover:text-white hover:underline">ইনস্টল ছাড়াই লগইন করুন</a>
      </main>
    </div>
  );
}
