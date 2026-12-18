import { AppWindow, BarChart3, Globe, Link2, Megaphone, Palette, PenLine, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { BrandFooter, BrandStripe, ContactButtons } from "@/components/Brand";
import { Logo } from "@/components/ui/Logo";
import { BRAND, facebookLink, whatsappLink } from "@/lib/brand";
import { siteUrl } from "@/lib/site";

const SERVICES = [
  { icon: Megaphone, title: "Facebook বিজ্ঞাপন", text: "আপনার পণ্য বা সার্ভিসের জন্য সঠিক মানুষের কাছে বিজ্ঞাপন পৌঁছে দিই, যাতে মেসেজ আর অর্ডার আসে।" },
  { icon: Palette, title: "গ্রাফিক্স ডিজাইন", text: "বিজ্ঞাপন, পোস্ট, লোগো আর ব্র্যান্ডের জন্য চোখে পড়ার মতো ডিজাইন।" },
  { icon: Globe, title: "ওয়েব ডেভেলপমেন্ট", text: "আপনার ব্যবসার জন্য দ্রুত, মোবাইলে সুন্দর দেখায় এমন ওয়েবসাইট।" },
  { icon: AppWindow, title: "ওয়েব অ্যাপ ডেভেলপমেন্ট", text: "ব্যবসার কাজ সহজ করার জন্য নিজস্ব ওয়েব অ্যাপ, যা ফোনে অ্যাপের মতো ইনস্টলও করা যায়।" },
  { icon: PenLine, title: "কন্টেন্ট সার্ভিস", text: "পেজের পোস্ট, বিজ্ঞাপনের লেখা আর কন্টেন্ট, যা কাস্টমারের সাথে কথা বলে।" },
];

const PROMISES = [
  { icon: BarChart3, title: "সৎ ও পরিষ্কার রিপোর্ট", text: "কত টাকা খরচ হলো, কতজন দেখল, কতগুলো মেসেজ এলো, সব সংখ্যা সরাসরি Meta থেকে আসে।" },
  { icon: Link2, title: "নিজস্ব রিপোর্ট লিংক", text: "বিজ্ঞাপনের প্রতিটি ক্লায়েন্ট পান নিজের গোপন লিংক। যেকোনো সময় ফোন থেকে হিসাব দেখতে পারেন।" },
  { icon: ShieldCheck, title: "নিরাপদ ও গোপন", text: "আপনার ক্যাম্পেইন শুধু আপনিই দেখতে পারবেন। অন্য কেউ আপনার তথ্য দেখতে পারবে না।" },
];

const STEPS = [
  "WhatsApp বা Facebook-এ আমাদের মেসেজ দিন, আপনার ব্যবসা আর কী দরকার তা বলুন।",
  "আমরা পরিকল্পনা আর বাজেট ঠিক করে কাজ শুরু করি।",
  "বিজ্ঞাপনের ক্ষেত্রে আপনি পান নিজের রিপোর্ট লিংক, যা প্রতি ঘণ্টায় আপডেট হয়।",
];

function JsonLd() {
  const sameAs = [facebookLink()].filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    description: "ডিজিটাল মার্কেটিং এজেন্সি: Facebook বিজ্ঞাপন, গ্রাফিক্স ডিজাইন, ওয়েব ও ওয়েব অ্যাপ ডেভেলপমেন্ট, কন্টেন্ট সার্ভিস।",
    name: BRAND.name,
    url: siteUrl(),
    logo: `${siteUrl()}/brand/next-digital-logo.png`,
    ...(sameAs.length ? { sameAs } : {}),
    ...(BRAND.whatsappNumber ? { contactPoint: { "@type": "ContactPoint", telephone: `+${BRAND.whatsappNumber}`, contactType: "customer service", availableLanguage: ["bn", "en"] } } : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function HomeScreen() {
  const wa = whatsappLink(`হ্যালো ${BRAND.name}, আমি আপনাদের সার্ভিস নিয়ে কথা বলতে চাই।`);
  return (
    <div className="flex min-h-screen flex-col bg-ink-950 text-white">
      <JsonLd />
      <BrandStripe />
      <header className="border-b border-white/5">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Logo />
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="hidden h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-600 sm:inline-flex">
              যোগাযোগ করুন
            </a>
          )}
        </div>
      </header>

      <main className="flex-1">
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-brand/25 blur-[120px]" />
          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <p className="text-base font-bold text-brand">ডিজিটাল মার্কেটিং এজেন্সি</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
              {BRAND.name}: আপনার ব্যবসার ডিজিটাল পার্টনার
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-zinc-300">
              Facebook বিজ্ঞাপন, গ্রাফিক্স ডিজাইন, ওয়েবসাইট, ওয়েব অ্যাপ আর কন্টেন্ট, সব এক জায়গায়। {BRAND.messages[0]}
            </p>
            <ContactButtons className="mt-8" />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="services">
          <h2 id="services" className="text-2xl font-bold sm:text-3xl">আমরা কী করি</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-white/10 bg-white/[.03] p-6">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{text}</p>
              </div>
            ))}
          </div>
        </section>


        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="why">
          <h2 id="why" className="text-2xl font-bold sm:text-3xl">কেন Next Digital</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {PROMISES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-brand/20 bg-brand/[.04] p-6">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand"><Icon className="h-5 w-5" /></span>
                <h3 className="mt-4 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="how">
          <h2 id="how" className="text-2xl font-bold sm:text-3xl">কীভাবে কাজ করি</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[.03] p-6">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold">{i + 1}</span>
                <p className="text-sm leading-relaxed text-zinc-300">{s}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6" aria-labelledby="contact">
          <div className="rounded-2xl border border-brand/30 bg-gradient-to-br from-brand/25 via-ink-800 to-ink-950 p-8">
            <h2 id="contact" className="text-2xl font-bold sm:text-3xl">আপনার ব্যবসাকে অনলাইনে বড় করুন</h2>
            <p className="mt-3 max-w-xl text-zinc-300">কোনো প্রশ্ন বা নতুন কাজ? যেকোনো সময় মেসেজ দিন, আমরা সাহায্য করব।</p>
            <ContactButtons className="mt-6" />
          </div>
        </section>
      </main>

      <BrandFooter contacts={false} />
      <p className="bg-ink-950 pb-6 text-center text-xs text-zinc-600">
        <Link href="/login" className="hover:text-zinc-400">অ্যাডমিন</Link>
      </p>
    </div>
  );
}
