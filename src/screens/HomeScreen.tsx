import {
  AppWindow,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Clock,
  Globe,
  Languages,
  Link2,
  Megaphone,
  Menu,
  Palette,
  PenLine,
  Plus,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { BRAND, facebookLink, messengerLink, whatsappLink } from "@/lib/brand";
import { siteUrl } from "@/lib/site";

/* ------------------------------------------------------------------ content */

const NAV = [
  { href: "#services", label: "সার্ভিস" },
  { href: "#reports", label: "লাইভ রিপোর্ট" },
  { href: "#process", label: "কাজের ধাপ" },
  { href: "#faq", label: "প্রশ্নোত্তর" },
  { href: "#contact", label: "যোগাযোগ" },
];

const SERVICES = [
  {
    icon: Megaphone,
    title: "Facebook বিজ্ঞাপন",
    text: "সঠিক মানুষের কাছে আপনার বিজ্ঞাপন পৌঁছে দিই, যাতে মেসেজ, লিড আর বিক্রি বাড়ে।",
    points: ["অডিয়েন্স ও বাজেট পরিকল্পনা", "ক্যাম্পেইন সেটআপ ও নিয়মিত দেখাশোনা", "লাইভ রিপোর্ট লিংক"],
  },
  {
    icon: Palette,
    title: "গ্রাফিক্স ডিজাইন",
    text: "বিজ্ঞাপন, পোস্ট আর ব্র্যান্ডের জন্য এমন ডিজাইন, যা স্ক্রল থামিয়ে দেয়।",
    points: ["বিজ্ঞাপন ও সোশ্যাল পোস্ট", "লোগো ও ব্র্যান্ড আইডেন্টিটি", "ব্যানার ও প্রিন্ট ডিজাইন"],
  },
  {
    icon: Globe,
    title: "ওয়েব ডেভেলপমেন্ট",
    text: "দ্রুত, নিরাপদ আর মোবাইলে সুন্দর দেখায় এমন ব্যবসার ওয়েবসাইট।",
    points: ["কোম্পানি ও ল্যান্ডিং পেজ", "ই-কমার্স ওয়েবসাইট", "Google-এ খুঁজে পাওয়ার উপযোগী"],
  },
  {
    icon: AppWindow,
    title: "ওয়েব অ্যাপ ডেভেলপমেন্ট",
    text: "আপনার ব্যবসার কাজ সহজ করার জন্য নিজস্ব সফটওয়্যার, যা ফোনে অ্যাপের মতো ইনস্টল করা যায়।",
    points: ["ড্যাশবোর্ড ও ম্যানেজমেন্ট সিস্টেম", "ক্লায়েন্ট পোর্টাল", "ফোনে ইনস্টলযোগ্য অ্যাপ"],
  },
  {
    icon: PenLine,
    title: "কন্টেন্ট সার্ভিস",
    text: "পেজের পোস্ট আর বিজ্ঞাপনের লেখা, যা কাস্টমারের ভাষায় কথা বলে।",
    points: ["পোস্ট ও ক্যাপশন লেখা", "বিজ্ঞাপনের কপি", "কন্টেন্ট ক্যালেন্ডার"],
  },
];

const TRUST = [
  { icon: BadgeCheck, label: "সব সংখ্যা সরাসরি Meta থেকে" },
  { icon: Clock, label: "রিপোর্ট প্রতি ঘণ্টায় আপডেট" },
  { icon: ShieldCheck, label: "প্রতিটি ক্লায়েন্টের আলাদা নিরাপদ লিংক" },
  { icon: Languages, label: "বাংলায় সাপোর্ট" },
];

const REPORT_POINTS = [
  "কত টাকা খরচ হলো, কতজন দেখল, কতগুলো মেসেজ এলো, সব এক জায়গায়।",
  "Facebook-এ লগইন ছাড়াই ফোন থেকে দেখা যায়, অ্যাপ হিসেবে ইনস্টলও করা যায়।",
  "আপনার লিংকে শুধু আপনার ক্যাম্পেইন। অন্য কেউ আপনার তথ্য দেখতে পারে না।",
];

const STEPS = [
  { title: "কথা বলি", text: "WhatsApp বা Facebook-এ আপনার ব্যবসা আর লক্ষ্য সম্পর্কে জানান।" },
  { title: "পরিকল্পনা", text: "আপনার বাজেট আর লক্ষ্য অনুযায়ী কাজের পরিকল্পনা ঠিক করি।" },
  { title: "কাজ শুরু", text: "ডিজাইন, কন্টেন্ট, বিজ্ঞাপন বা ওয়েবসাইট, পরিকল্পনা মতো কাজ চালু করি।" },
  { title: "রিপোর্ট ও উন্নতি", text: "ফলাফল দেখে নিয়মিত উন্নতি করি। বিজ্ঞাপনের হিসাব দেখেন নিজের লিংকে।" },
];

const FAQ = [
  {
    q: "বিজ্ঞাপনের রিপোর্ট আমি কীভাবে দেখব?",
    a: "ক্যাম্পেইন শুরু হলে আপনি একটা নিজস্ব লিংক আর ক্যাম্পেইন আইডি পাবেন। লিংক খুলে আইডি দিলেই খরচ, রিচ, মেসেজসহ সব হিসাব দেখতে পারবেন। একই লিংক ক্যাম্পেইন চলাকালীন যতবার খুশি ব্যবহার করা যায়।",
  },
  {
    q: "রিপোর্টের তথ্য কি সঠিক?",
    a: "হ্যাঁ। সব সংখ্যা সরাসরি Meta (Facebook)-এর সিস্টেম থেকে আসে এবং প্রতি ঘণ্টায় নিজে থেকে আপডেট হয়। আমরা হাতে কোনো সংখ্যা বসাই না।",
  },
  {
    q: "অন্য কেউ কি আমার রিপোর্ট দেখতে পারবে?",
    a: "না। প্রতিটি লিংক একজন ক্লায়েন্টের একটি ক্যাম্পেইনের জন্য, আর খুলতে সঠিক ক্যাম্পেইন আইডি লাগে। কাজ শেষ হলে লিংক বন্ধ করে দেওয়া যায়।",
  },
  {
    q: "আপনারা কী কী সার্ভিস দেন?",
    a: "Facebook বিজ্ঞাপন, গ্রাফিক্স ডিজাইন, ওয়েবসাইট তৈরি, ওয়েব অ্যাপ তৈরি এবং কন্টেন্ট লেখা। একটা বা একাধিক সার্ভিস একসাথে নিতে পারেন।",
  },
  {
    q: "কাজ শুরু করতে কী করতে হবে?",
    a: "WhatsApp বা Facebook পেজে মেসেজ দিন। আপনার ব্যবসা আর কী দরকার জানালে আমরা পরিকল্পনা আর খরচ জানিয়ে দেব।",
  },
];

/* ------------------------------------------------------------------ helpers */

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const btnPrimary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-brand px-6 text-[15px] font-semibold text-white shadow-[0_12px_32px_-10px_rgba(227,6,19,.7)] transition hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const btnGhost =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand">
      <span aria-hidden="true" className="h-px w-6 bg-brand" />
      {children}
    </p>
  );
}

function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <div className="max-w-2xl">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-relaxed text-zinc-400 sm:text-lg">{text}</p>}
    </div>
  );
}

function JsonLd() {
  const sameAs = [facebookLink()].filter(Boolean);
  const data = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BRAND.name,
    description: "ডিজিটাল মার্কেটিং এজেন্সি: Facebook বিজ্ঞাপন, গ্রাফিক্স ডিজাইন, ওয়েব ও ওয়েব অ্যাপ ডেভেলপমেন্ট, কন্টেন্ট সার্ভিস।",
    url: siteUrl(),
    logo: `${siteUrl()}/brand/next-digital-logo.png`,
    ...(sameAs.length ? { sameAs } : {}),
    ...(BRAND.whatsappNumber
      ? { contactPoint: { "@type": "ContactPoint", telephone: `+${BRAND.whatsappNumber}`, contactType: "customer service", availableLanguage: ["bn", "en"] } }
      : {}),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2zm0 18.1a8.15 8.15 0 0 1-4.16-1.14l-.3-.18-3.07.89.9-2.99-.2-.31a8.17 8.17 0 1 1 6.83 3.73zm4.48-6.11c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.04-.38-1.98-1.22a7.42 7.42 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.31 2.74 2.74 0 0 0-.86 2.03c0 1.2.88 2.36 1 2.52.12.17 1.72 2.63 4.18 3.69.58.25 1.04.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.21-.58.21-1.07.15-1.17-.06-.11-.22-.17-.47-.29z" />
    </svg>
  );
}

/** Abstract picture of the client report screen. Shapes only, no numbers. */
function ReportMockup() {
  const bars = [38, 52, 44, 66, 58, 74, 62, 86, 78, 92, 84, 100];
  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute -inset-6 rounded-[2rem] bg-brand/20 blur-3xl" />
      <figure className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-800/90 shadow-2xl shadow-black/50 backdrop-blur">
        <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
          <span className="ml-3 h-5 flex-1 rounded-md bg-white/5" />
        </div>
        <div className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="h-2.5 w-24 rounded bg-brand/70" />
              <div className="mt-2 h-4 w-40 rounded bg-white/80" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Active
            </span>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="rounded-xl border border-white/5 bg-white/[.03] p-3">
                <div className="h-2 w-12 rounded bg-white/20" />
                <div className={"mt-3 h-4 rounded " + (i === 0 ? "w-16 bg-brand" : "w-12 bg-white/70")} />
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-white/5 bg-white/[.02] p-4">
            <div className="flex h-28 items-end gap-1.5">
              {bars.map((h, i) => (
                <div key={i} className="flex-1 rounded-t bg-gradient-to-t from-brand/40 to-brand" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
        <figcaption className="border-t border-white/5 px-5 py-3 text-xs text-zinc-500">ক্লায়েন্টের লাইভ রিপোর্ট পেজের নমুনা ছবি</figcaption>
      </figure>
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export function HomeScreen() {
  const wa = whatsappLink(`হ্যালো ${BRAND.name}, আমি আপনাদের সার্ভিস নিয়ে কথা বলতে চাই।`);
  const fb = facebookLink();
  const ms = messengerLink();
  const phone = BRAND.whatsappNumber ? `+${BRAND.whatsappNumber.replace(/^(\d{3})(\d{4})(\d+)$/, "$1 $2-$3")}` : null;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ink-950 text-white">
      <JsonLd />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/80 backdrop-blur-xl">
        <div aria-hidden="true" className="h-0.5 w-full bg-gradient-to-r from-brand-600 via-brand to-brand-600" />
        <div className={container + " flex h-16 items-center justify-between gap-6"}>
          <a href="#top" aria-label="Next Digital হোম"><Logo className="!h-8 sm:!h-9" /></a>
          <nav aria-label="মূল মেনু" className="hidden items-center gap-7 lg:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="text-sm font-medium text-zinc-400 transition hover:text-white">{n.label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="hidden h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-600 sm:inline-flex">
                <WhatsAppIcon className="h-4 w-4" /> ফ্রি পরামর্শ
              </a>
            )}
            <details className="group relative lg:hidden">
              <summary aria-label="মেনু" className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-lg ring-1 ring-white/10 [&::-webkit-details-marker]:hidden">
                <Menu className="h-5 w-5" />
              </summary>
              <nav aria-label="মোবাইল মেনু" className="absolute right-0 top-12 w-56 rounded-xl border border-white/10 bg-ink-800 p-2 shadow-2xl">
                {NAV.map((n) => (
                  <a key={n.href} href={n.href} className="block rounded-lg px-3 py-2.5 text-sm text-zinc-300 hover:bg-white/5 hover:text-white">{n.label}</a>
                ))}
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-brand px-3 py-2.5 text-sm font-semibold">
                    <WhatsAppIcon className="h-4 w-4" /> ফ্রি পরামর্শ
                  </a>
                )}
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.035)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[880px] -translate-x-1/2 rounded-full bg-brand/20 blur-[140px]" />
          <div className={container + " relative grid items-center gap-14 pb-20 pt-16 sm:pt-24 lg:grid-cols-[1.1fr_.9fr] lg:pb-28"}>
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-xs font-semibold text-zinc-300">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" /> ডিজিটাল মার্কেটিং এজেন্সি
              </span>
              <h1 className="mt-6 text-[2.5rem] font-extrabold leading-[1.15] tracking-tight sm:text-6xl">
                আপনার ব্যবসা বড় করার <span className="bg-gradient-to-r from-brand to-[#ff4d57] bg-clip-text text-transparent">ডিজিটাল পার্টনার</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-zinc-400">
                Facebook বিজ্ঞাপন, ডিজাইন, ওয়েবসাইট, ওয়েব অ্যাপ আর কন্টেন্ট, সব এক টিমের কাছে। আর বিজ্ঞাপনের প্রতিটি টাকার হিসাব দেখুন নিজের লাইভ রিপোর্টে।
              </p>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={btnPrimary}>
                    <WhatsAppIcon className="h-5 w-5" /> ফ্রি পরামর্শ নিন
                  </a>
                )}
                <a href="#services" className={btnGhost}>
                  সার্ভিসগুলো দেখুন <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </div>
            <ReportMockup />
          </div>
        </section>

        {/* Trust strip */}
        <section aria-label="আমাদের নিশ্চয়তা" className="border-y border-white/5 bg-white/[.015]">
          <ul className={container + " grid grid-cols-2 gap-x-6 gap-y-5 py-7 lg:grid-cols-4"}>
            {TRUST.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3 text-sm font-medium text-zinc-300">
                <Icon className="h-5 w-5 shrink-0 text-brand" /> {label}
              </li>
            ))}
          </ul>
        </section>

        {/* Services */}
        <section id="services" className={container + " scroll-mt-20 py-20 sm:py-28"}>
          <SectionHead eyebrow="আমাদের সার্ভিস" title="এক জায়গায় আপনার ব্যবসার সব ডিজিটাল কাজ" text="আইডিয়া থেকে ডিজাইন, ওয়েবসাইট থেকে বিজ্ঞাপন, পুরো কাজটা আমরা একসাথে সামলাই।" />
          <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {SERVICES.map(({ icon: Icon, title, text, points }, i) => {
              const link = whatsappLink(`হ্যালো ${BRAND.name}, আমি "${title}" সার্ভিস নিয়ে জানতে চাই।`);
              return (
                <article key={title} className="group relative flex flex-col rounded-2xl border border-white/[.08] bg-gradient-to-b from-white/[.04] to-transparent p-7 transition hover:-translate-y-1 hover:border-brand/40">
                  <div className="flex items-start justify-between">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20 transition group-hover:bg-brand group-hover:text-white">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="font-mono text-sm text-zinc-600">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-bold">{title}</h3>
                  <p className="mt-2 text-[15px] leading-relaxed text-zinc-400">{text}</p>
                  <ul className="mt-5 space-y-2 border-t border-white/5 pt-5">
                    {points.map((p) => (
                      <li key={p} className="flex items-center gap-2.5 text-sm text-zinc-300">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" /> {p}
                      </li>
                    ))}
                  </ul>
                  {link && (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-white transition group-hover:text-brand">
                      বিস্তারিত জানুন <ArrowUpRight className="h-4 w-4" />
                    </a>
                  )}
                </article>
              );
            })}
            <article className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-brand to-brand-600 p-7">
              <div>
                <h3 className="text-xl font-bold">কোনটা লাগবে বুঝতে পারছেন না?</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-white/85">আপনার ব্যবসার কথা বলুন। কোন সার্ভিস আপনার জন্য ঠিক, আমরা বুঝিয়ে বলব।</p>
              </div>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex h-11 w-fit items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-ink-900 transition hover:bg-zinc-200">
                  <WhatsAppIcon className="h-4 w-4" /> কথা বলুন
                </a>
              )}
            </article>
          </div>
        </section>

        {/* Live report spotlight */}
        <section id="reports" className="scroll-mt-20 border-y border-white/5 bg-gradient-to-b from-ink-900 to-ink-950">
          <div className={container + " grid items-center gap-14 py-20 sm:py-28 lg:grid-cols-2"}>
            <div className="order-2 lg:order-1"><ReportMockup /></div>
            <div className="order-1 lg:order-2">
              <SectionHead eyebrow="কেন Next Digital" title="আপনার টাকার হিসাব, সবসময় আপনার হাতে" text="বিজ্ঞাপনের প্রতিটি ক্লায়েন্ট পান নিজের লাইভ রিপোর্ট লিংক। আর অনুমান নয়, আর স্ক্রিনশটের অপেক্ষা নয়।" />
              <ul className="mt-8 space-y-4">
                {REPORT_POINTS.map((p, i) => {
                  const Icon = [BarChart3, Smartphone, Link2][i];
                  return (
                    <li key={p} className="flex gap-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/5 text-brand ring-1 ring-white/10"><Icon className="h-5 w-5" /></span>
                      <p className="pt-2 text-[15px] leading-relaxed text-zinc-300">{p}</p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </section>

        {/* Process */}
        <section id="process" className={container + " scroll-mt-20 py-20 sm:py-28"}>
          <SectionHead eyebrow="কাজের ধাপ" title="সহজ চারটি ধাপে কাজ শুরু" />
          <ol className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div aria-hidden="true" className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-brand/0 via-brand/40 to-brand/0 lg:block" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border border-white/[.08] bg-ink-950 p-6">
                <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-xl font-extrabold shadow-[0_10px_30px_-10px_rgba(227,6,19,.8)]">{i + 1}</span>
                <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-white/5">
          <div className={container + " grid gap-12 py-20 sm:py-28 lg:grid-cols-[.8fr_1.2fr]"}>
            <SectionHead eyebrow="প্রশ্নোত্তর" title="সাধারণ কিছু প্রশ্ন" text="আরও কিছু জানতে চাইলে সরাসরি মেসেজ দিন।" />
            <div className="divide-y divide-white/[.08] rounded-2xl border border-white/[.08] bg-white/[.02]">
              {FAQ.map((f, i) => (
                <details key={f.q} className="group px-6" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-semibold [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <Plus className="h-5 w-5 shrink-0 text-brand transition group-open:rotate-45" />
                  </summary>
                  <p className="pb-6 text-[15px] leading-relaxed text-zinc-400">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section id="contact" className={container + " scroll-mt-20 pb-20 sm:pb-28"}>
          <div className="relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-brand/30 via-ink-800 to-ink-950 px-7 py-14 sm:px-14">
            <div aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/30 blur-[100px]" />
            <div className="relative grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
              <div>
                <h2 className="text-3xl font-bold leading-tight sm:text-4xl">চলুন, আপনার ব্যবসাকে অনলাইনে বড় করি</h2>
                <p className="mt-4 max-w-lg text-lg text-zinc-300">একটা মেসেজই যথেষ্ট। আপনার কী দরকার জানান, আমরা পরিকল্পনা নিয়ে ফিরব।</p>
              </div>
              <div className="flex flex-col gap-3">
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={btnPrimary + " h-14 text-base"}>
                    <WhatsAppIcon className="h-5 w-5" /> WhatsApp-এ মেসেজ দিন
                  </a>
                )}
                {ms && (
                  <a href={ms} target="_blank" rel="noopener noreferrer" className={btnGhost + " h-14 bg-white/5 text-base"}>
                    Messenger-এ মেসেজ দিন
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-black/40">
        <div className={container + " grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]"}>
          <div>
            <Logo className="!h-9" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">{BRAND.tagline} ডিজাইন, ওয়েব আর কন্টেন্টসহ আপনার ব্যবসার সব ডিজিটাল কাজের পার্টনার।</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">সার্ভিস</h3>
            <ul className="mt-4 space-y-2.5">
              {SERVICES.map((s) => (
                <li key={s.title}><a href="#services" className="text-sm text-zinc-400 transition hover:text-white">{s.title}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">যোগাযোগ</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {wa && phone && (
                <li><a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-zinc-400 transition hover:text-white"><WhatsAppIcon className="h-4 w-4" /> {phone}</a></li>
              )}
              {fb && (
                <li><a href={fb} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-zinc-400 transition hover:text-white"><ArrowUpRight className="h-4 w-4" /> Facebook পেজ</a></li>
              )}
              {ms && (
                <li><a href={ms} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-zinc-400 transition hover:text-white"><ArrowUpRight className="h-4 w-4" /> Messenger</a></li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-white/5">
          <div className={container + " flex flex-col items-center justify-between gap-3 py-6 text-xs text-zinc-500 sm:flex-row"}>
            <p>© {BRAND.name}. সর্বস্বত্ব সংরক্ষিত।</p>
            <a href="/login" className="transition hover:text-zinc-300">অ্যাডমিন লগইন</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
