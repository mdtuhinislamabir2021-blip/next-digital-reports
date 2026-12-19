import {
  AppWindow,
  Check,
  Crosshair,
  FlaskConical,
  Gauge,
  GraduationCap,
  Home,
  MessageCircle,
  Repeat,
  Scissors,
  Shirt,
  ShoppingBag,
  Sofa,
  UtensilsCrossed,
  Wrench,
  X,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Clock,
  Globe,
  Languages,
  Link2,
  Megaphone,
  Palette,
  PenLine,
  Plus,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { AuditForm } from "@/components/home/AuditForm";
import { HomeHeader } from "@/components/home/HomeHeader";
import { BRAND, facebookLink, messengerLink, whatsappLink } from "@/lib/brand";
import { siteUrl } from "@/lib/site";

/* ------------------------------------------------------------------ content */

const NAV = [
  { href: "#services", label: "সার্ভিস" },
  { href: "#facebook-ads", label: "Facebook অ্যাড" },
  { href: "#reports", label: "লাইভ রিপোর্ট" },
  { href: "#process", label: "কাজের ধাপ" },
  { href: "#audit", label: "ফ্রি অডিট" },
  { href: "#faq", label: "প্রশ্নোত্তর" },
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
  { icon: Clock, label: "রিপোর্ট খুললেই লাইভ আপডেট" },
  { icon: ShieldCheck, label: "প্রতিটি ক্লায়েন্টের আলাদা নিরাপদ লিংক" },
  { icon: Languages, label: "বাংলায় সাপোর্ট" },
];

/** What Facebook ads management includes (our core service). */
const ADS_INCLUDED = [
  { icon: Crosshair, title: "সঠিক অডিয়েন্স", text: "বয়স, এলাকা, আগ্রহ আর আগের কাস্টমার দেখে ঠিক মানুষদের কাছে বিজ্ঞাপন পৌঁছাই।" },
  { icon: MessageCircle, title: "মেসেজ ক্যাম্পেইন", text: "Messenger আর WhatsApp-এ সরাসরি কাস্টমারের মেসেজ আনার ক্যাম্পেইন।" },
  { icon: ShoppingBag, title: "সেলস ক্যাম্পেইন", text: "ওয়েবসাইটে বিক্রির জন্য Pixel ও Conversions API সেটআপ, যাতে প্রতিটি পারচেজ গোনা হয়।" },
  { icon: Repeat, title: "রিটার্গেটিং", text: "যারা পেজ বা সাইট দেখে চলে গেছে, তাদের আবার বিজ্ঞাপন দেখিয়ে ফিরিয়ে আনি।" },
  { icon: FlaskConical, title: "ক্রিয়েটিভ টেস্টিং", text: "একাধিক ছবি, ভিডিও আর লেখা পরীক্ষা করে যেটা ভালো চলে সেটায় বাজেট বাড়াই।" },
  { icon: Gauge, title: "প্রতিদিন দেখাশোনা", text: "খরচ, রেজাল্ট আর প্রতি রেজাল্টের খরচ রোজ দেখে দরকার মতো বদলাই।" },
];

/** Kinds of businesses we run ads for. */
const INDUSTRIES = [
  { icon: ShoppingBag, label: "অনলাইন শপ ও ই-কমার্স" },
  { icon: Shirt, label: "ফ্যাশন ও পোশাক" },
  { icon: Scissors, label: "বিউটি, সেলুন ও হেয়ার কেয়ার" },
  { icon: Sofa, label: "ফার্নিচার ও ইন্টেরিয়র" },
  { icon: UtensilsCrossed, label: "রেস্টুরেন্ট ও খাবার" },
  { icon: GraduationCap, label: "শিক্ষা ও কোচিং" },
  { icon: Home, label: "রিয়েল এস্টেট" },
  { icon: Wrench, label: "সার্ভিস ব্যবসা" },
];

/** How we work, compared with what clients usually get. Only things we really do. */
const COMPARE = [
  { topic: "বিজ্ঞাপনের হিসাব", usual: "সপ্তাহ শেষে কয়েকটা স্ক্রিনশট", us: "নিজের লাইভ রিপোর্ট লিংক, যেকোনো সময়" },
  { topic: "সংখ্যার উৎস", usual: "হাতে বানানো রিপোর্ট", us: "সরাসরি Meta থেকে, কেউ বদলাতে পারে না" },
  { topic: "রেজাল্ট বোঝা", usual: "শুধু রিচ আর লাইক", us: "Ads Manager-এর মতোই রেজাল্ট: মেসেজ, পারচেজ, প্রতি রেজাল্টের খরচ" },
  { topic: "ভাষা", usual: "ইংরেজি টার্ম, জটিল চার্ট", us: "সহজ বাংলায়, ফোনে দেখার মতো করে" },
  { topic: "তথ্যের নিরাপত্তা", usual: "সবার জন্য একই শেয়ার করা ফাইল", us: "প্রতিটি ক্লায়েন্টের আলাদা লিংক আর আইডি" },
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
    a: "হ্যাঁ। সব সংখ্যা সরাসরি Meta (Facebook)-এর সিস্টেম থেকে আসে। রিপোর্ট খুললেই সেই মুহূর্তের সংখ্যা Facebook থেকে আনা হয়, আর খোলা থাকলে প্রতি মিনিটে আপডেট হয়। আমরা হাতে কোনো সংখ্যা বসাই না।",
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
    q: "বিজ্ঞাপন শুরু করলে কত দিনে ফল পাব?",
    a: "সাধারণত বিজ্ঞাপন চালুর পর Meta-র রিভিউ শেষ হলেই মেসেজ বা ভিজিট আসা শুরু হয়। তবে প্রথম কয়েক দিন Meta নিজে শিখতে থাকে (লার্নিং পিরিয়ড), তাই খরচ আর রেজাল্ট কিছুদিন পর স্থির হয়। আমরা এই সময়টা বেশি খেয়াল রাখি।",
  },
  {
    q: "আমার পেজের পাসওয়ার্ড দিতে হবে?",
    a: "না, কখনোই না। Meta Business-এ আমাদের পার্টনার হিসেবে অ্যাক্সেস দিলেই হয়। পেজ আর অ্যাড অ্যাকাউন্টের মালিক সবসময় আপনিই থাকবেন, চাইলে যেকোনো সময় অ্যাক্সেস সরিয়ে নিতে পারবেন।",
  },
  {
    q: "বিজ্ঞাপনের বাজেট আর সার্ভিস চার্জ কি আলাদা?",
    a: "হ্যাঁ। বিজ্ঞাপনের বাজেট খরচ হয় সরাসরি Meta-তে, আর তার প্রতিটি টাকার হিসাব আপনি লাইভ রিপোর্টে দেখেন। আমাদের সার্ভিস চার্জ কাজের পরিমাণ অনুযায়ী, যা শুরুতেই পরিষ্কার জানিয়ে দেওয়া হয়।",
  },
  {
    q: "ফ্রি অডিটে কী দেখা হয়?",
    a: "আপনার পেজ, আগের বিজ্ঞাপন (থাকলে) আর ব্যবসার লক্ষ্য দেখে আমরা বলি কোথায় টাকা নষ্ট হচ্ছে, কোন ধরনের ক্যাম্পেইন আপনার জন্য ভালো আর শুরু করতে কত বাজেট লাগতে পারে।",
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

/** Abstract phone showing the client report. Shapes only, no numbers. */
function PhoneMockup() {
  return (
    <div className="relative mx-auto w-[260px] sm:w-[290px]">
      <div aria-hidden="true" className="absolute -inset-10 rounded-full bg-brand/25 blur-3xl" />
      <figure className="relative rounded-[2.6rem] border border-white/15 bg-ink-900 p-3 shadow-2xl shadow-black/60">
        <div className="overflow-hidden rounded-[2rem] bg-ink-800">
          <div className="flex justify-center pt-3"><span className="h-5 w-24 rounded-full bg-black" /></div>
          <div className="px-4 pb-6 pt-4">
            <div className="h-2 w-16 rounded bg-brand/70" />
            <div className="mt-2 h-4 w-36 rounded bg-white/80" />
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-white/5 bg-white/[.04] p-3">
                  <div className="h-1.5 w-10 rounded bg-white/20" />
                  <div className={"mt-2.5 h-3.5 rounded " + (i === 0 ? "w-14 bg-brand" : "w-10 bg-white/70")} />
                </div>
              ))}
            </div>
            <svg viewBox="0 0 200 80" className="mt-5 w-full" aria-hidden="true">
              <defs>
                <linearGradient id="pm" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="#E30613" stopOpacity=".45" />
                  <stop offset="1" stopColor="#E30613" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d="M0 64 L25 58 L50 60 L75 44 L100 48 L125 30 L150 34 L175 16 L200 10 L200 80 L0 80 Z" fill="url(#pm)" />
              <path d="M0 64 L25 58 L50 60 L75 44 L100 48 L125 30 L150 34 L175 16 L200 10" fill="none" stroke="#E30613" strokeWidth="2.5" />
            </svg>
            <div className="mt-4 space-y-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between rounded-lg bg-white/[.03] px-3 py-2.5">
                  <div className="h-2 w-20 rounded bg-white/25" />
                  <div className="h-2 w-8 rounded bg-white/50" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <figcaption className="sr-only">ফোনে ক্লায়েন্টের লাইভ রিপোর্ট পেজের নমুনা ছবি</figcaption>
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

      <HomeHeader nav={NAV} whatsapp={wa} />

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
                <a href="#audit" className={btnPrimary}>
                  ফ্রি অ্যাড অডিট নিন <ArrowRight className="h-4 w-4" />
                </a>
                {wa && (
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={btnGhost}>
                    <WhatsAppIcon className="h-5 w-5" /> WhatsApp-এ কথা বলুন
                  </a>
                )}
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
                <article key={title} className="reveal group relative flex flex-col rounded-2xl border border-white/[.08] bg-gradient-to-b from-white/[.04] to-transparent p-7 transition hover:-translate-y-1 hover:border-brand/40">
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

        {/* Facebook ads deep dive */}
        <section id="facebook-ads" className="scroll-mt-20 border-t border-white/5 bg-white/[.015]">
          <div className={container + " py-20 sm:py-28"}>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <SectionHead eyebrow="Facebook বিজ্ঞাপন" title="শুধু বুস্ট না, পুরো ক্যাম্পেইন ম্যানেজমেন্ট" text="পোস্ট বুস্ট করলে টাকা যায়, কাস্টমার আসে না। আমরা Ads Manager দিয়ে লক্ষ্য ধরে ক্যাম্পেইন চালাই, যাতে প্রতিটি টাকা কাজে লাগে।" />
              <a href="#audit" className={btnGhost + " w-fit shrink-0"}>ফ্রি অডিট নিন <ArrowRight className="h-4 w-4" /></a>
            </div>
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ADS_INCLUDED.map(({ icon: Icon, title, text }) => (
                <article key={title} className="reveal flex gap-4 rounded-2xl border border-white/[.08] bg-ink-950 p-6">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20"><Icon className="h-5 w-5" /></span>
                  <div>
                    <h3 className="text-lg font-bold">{title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{text}</p>
                  </div>
                </article>
              ))}
            </div>

            <div className="mt-16">
              <h3 className="text-center text-sm font-semibold uppercase tracking-wider text-zinc-500">যে ধরনের ব্যবসার জন্য কাজ করি</h3>
              <ul className="mt-6 flex flex-wrap justify-center gap-3">
                {INDUSTRIES.map(({ icon: Icon, label }) => (
                  <li key={label} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.03] px-4 py-2.5 text-sm font-medium text-zinc-200">
                    <Icon className="h-4 w-4 text-brand" /> {label}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Live report spotlight */}
        <section id="reports" className="scroll-mt-20 border-y border-white/5 bg-gradient-to-b from-ink-900 to-ink-950">
          <div className={container + " grid items-center gap-14 py-20 sm:py-28 lg:grid-cols-2"}>
            <div className="order-2 lg:order-1"><PhoneMockup /></div>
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

        {/* Comparison */}
        <section aria-labelledby="compare-title" className={container + " py-20 sm:py-28"}>
          <div className="max-w-2xl">
            <Eyebrow>পার্থক্য</Eyebrow>
            <h2 id="compare-title" className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">অন্যদের সাথে আমাদের পার্থক্য</h2>
          </div>
          <div className="mt-10 overflow-hidden rounded-2xl border border-white/[.08]">
            <div className="hidden grid-cols-[1fr_1.2fr_1.4fr] bg-white/[.04] text-sm font-semibold sm:grid">
              <span className="px-6 py-4 text-zinc-400">বিষয়</span>
              <span className="px-6 py-4 text-zinc-400">সাধারণত যা পান</span>
              <span className="bg-brand/10 px-6 py-4 text-white">{BRAND.name}-এ</span>
            </div>
            <ul className="divide-y divide-white/[.06]">
              {COMPARE.map((c) => (
                <li key={c.topic} className="grid gap-2 px-6 py-5 sm:grid-cols-[1fr_1.2fr_1.4fr] sm:gap-0 sm:p-0">
                  <span className="font-semibold sm:px-6 sm:py-5">{c.topic}</span>
                  <span className="flex items-start gap-2 text-sm text-zinc-500 sm:px-6 sm:py-5"><X className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" /> {c.usual}</span>
                  <span className="flex items-start gap-2 text-sm text-zinc-200 sm:bg-brand/[.06] sm:px-6 sm:py-5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-brand" /> {c.us}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Process */}
        <section id="process" className={container + " scroll-mt-20 py-20 sm:py-28"}>
          <SectionHead eyebrow="কাজের ধাপ" title="সহজ চারটি ধাপে কাজ শুরু" />
          <ol className="relative mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div aria-hidden="true" className="absolute left-0 right-0 top-7 hidden h-px bg-gradient-to-r from-brand/0 via-brand/40 to-brand/0 lg:block" />
            {STEPS.map((s, i) => (
              <li key={s.title} className="reveal relative rounded-2xl border border-white/[.08] bg-ink-950 p-6">
                <span className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-brand text-xl font-extrabold shadow-[0_10px_30px_-10px_rgba(227,6,19,.8)]">{i + 1}</span>
                <h3 className="mt-5 text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Free audit */}
        <section id="audit" className="scroll-mt-20 border-t border-white/5 bg-gradient-to-b from-ink-900 to-ink-950">
          <div className={container + " grid gap-12 py-20 sm:py-28 lg:grid-cols-[.85fr_1.15fr]"}>
            <div>
              <SectionHead eyebrow="ফ্রি অ্যাড অডিট" title="আপনার বিজ্ঞাপনে কোথায় টাকা নষ্ট হচ্ছে, জেনে নিন" text="কয়েকটা তথ্য দিন। আমরা আপনার পেজ আর লক্ষ্য দেখে পরামর্শ দেব, কোনো খরচ বা বাধ্যবাধকতা ছাড়া।" />
              <ul className="mt-8 space-y-3">
                {["কোন ক্যাম্পেইন আপনার ব্যবসার জন্য ঠিক", "শুরু করতে কত বাজেট লাগতে পারে", "আগের বিজ্ঞাপনে কী ভুল হচ্ছিল (থাকলে)", "কাস্টমার পর্যন্ত পৌঁছানোর পরিকল্পনা"].map((t) => (
                  <li key={t} className="flex items-center gap-3 text-[15px] text-zinc-300">
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand"><Check className="h-3.5 w-3.5" /></span> {t}
                  </li>
                ))}
              </ul>
            </div>
            <AuditForm />
          </div>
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
          <div className="reveal relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-brand/30 via-ink-800 to-ink-950 px-7 py-14 sm:px-14">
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

      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp-এ মেসেজ দিন" className="fixed bottom-5 right-5 z-40 hidden h-14 w-14 sm:inline-flex items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,.7)] transition hover:scale-105 [padding-bottom:env(safe-area-inset-bottom)]">
          <WhatsAppIcon className="h-7 w-7" />
        </a>
      )}

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-white/10 bg-ink-950/95 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
        <a href="#audit" className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-brand text-[15px] font-semibold text-white">ফ্রি অডিট</a>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[15px] font-semibold text-white">
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp
          </a>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-black/40 pb-20 sm:pb-0">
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
