import { ArrowRight, Check, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { HomeHeader } from "@/components/home/HomeHeader";
import { OfficeCard, SiteActions, SiteFooter } from "@/components/home/SiteChrome";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { BRAND, whatsappLink } from "@/lib/brand";
import { SERVICES, type Service } from "@/lib/services";
import { siteUrl } from "@/lib/site";

const NAV = [
  { href: "/#services", label: "সার্ভিস" },
  { href: "/#reports", label: "লাইভ রিপোর্ট" },
  { href: "/#process", label: "কাজের ধাপ" },
  { href: "/#audit", label: "ফ্রি অডিট" },
  { href: "/#contact", label: "যোগাযোগ" },
];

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

function JsonLd({ s }: { s: Service }) {
  const url = `${siteUrl()}/services/${s.slug}`;
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Service",
      name: s.title,
      description: s.seo,
      url,
      areaServed: "BD",
      provider: { "@type": "ProfessionalService", name: BRAND.name, url: siteUrl() },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "হোম", item: `${siteUrl()}/` },
        { "@type": "ListItem", position: 2, name: s.title, item: url },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: s.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/** One service, at /services/<slug>. Content comes from lib/services. */
export function ServiceScreen({ service: s }: { service: Service }) {
  const wa = whatsappLink(`হ্যালো ${BRAND.name}, আমি "${s.title}" সার্ভিস নিয়ে জানতে চাই।`);
  const isAds = s.slug === "facebook-ads";
  const Icon = s.icon;
  const others = SERVICES.filter((o) => o.slug !== s.slug);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-ink-950 text-white">
      <JsonLd s={s} />
      <HomeHeader nav={NAV} whatsapp={wa} />

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-white/5">
          <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full bg-brand/15 blur-[140px]" />
          <div className={container + " relative pb-16 pt-10 sm:pb-24 sm:pt-14"}>
            <nav aria-label="আপনি এখানে" className="flex flex-wrap items-center gap-1.5 text-sm text-zinc-500">
              <Link href="/" className="transition hover:text-white">হোম</Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link href="/#services" className="transition hover:text-white">সার্ভিস</Link>
              <ChevronRight className="h-3.5 w-3.5" />
              <span className="text-zinc-300" aria-current="page">{s.title}</span>
            </nav>
            <div className="mt-10 grid items-center gap-10 lg:grid-cols-[1.4fr_.6fr]">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.04] px-3 py-1.5 text-xs font-semibold text-zinc-300">
                  <Icon className="h-3.5 w-3.5 text-brand" /> {s.title}
                </span>
                <h1 className="mt-6 text-[2.2rem] font-extrabold leading-[1.18] tracking-tight sm:text-5xl">{s.headline}</h1>
                <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-400">{s.intro}</p>
                <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                  {isAds ? (
                    <Link href="/#audit" className={btnPrimary}>ফ্রি অ্যাড অডিট নিন <ArrowRight className="h-4 w-4" /></Link>
                  ) : wa && (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className={btnPrimary}><WhatsAppIcon className="h-5 w-5" /> ফ্রি পরামর্শ নিন</a>
                  )}
                  {isAds && wa ? (
                    <a href={wa} target="_blank" rel="noopener noreferrer" className={btnGhost}><WhatsAppIcon className="h-5 w-5" /> WhatsApp-এ কথা বলুন</a>
                  ) : (
                    <Link href="/#services" className={btnGhost}>সব সার্ভিস দেখুন</Link>
                  )}
                </div>
              </div>
              <div aria-hidden="true" className="hidden justify-center lg:flex">
                <div className="flex h-48 w-48 items-center justify-center rounded-[2.5rem] bg-gradient-to-br from-brand to-brand-600 shadow-[0_30px_80px_-20px_rgba(227,6,19,.7)]">
                  <Icon className="h-20 w-20 text-white" strokeWidth={1.5} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What you get */}
        <section className={container + " py-20 sm:py-24"}>
          <Eyebrow>যা যা পাবেন</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">এই সার্ভিসে কী কী থাকে</h2>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {s.included.map(({ icon: I = Check, title, text }) => (
              <article key={title} className="reveal flex gap-4 rounded-2xl border border-white/[.08] bg-white/[.02] p-6">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand ring-1 ring-brand/20"><I className="h-5 w-5" /></span>
                <div>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{text}</p>
                </div>
              </article>
            ))}
          </div>
          <div className="mt-12 rounded-2xl border border-white/[.08] bg-white/[.02] p-6 sm:p-8">
            <h3 className="text-lg font-bold">কাদের জন্য</h3>
            <ul className="mt-4 flex flex-wrap gap-2.5">
              {s.forWho.map((w) => (
                <li key={w} className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-ink-950 px-4 py-2 text-sm text-zinc-200"><Check className="h-4 w-4 text-brand" /> {w}</li>
              ))}
            </ul>
          </div>
        </section>

        {/* Steps */}
        <section className="border-y border-white/5 bg-gradient-to-b from-ink-900 to-ink-950">
          <div className={container + " py-20 sm:py-24"}>
            <Eyebrow>কাজের ধাপ</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">কীভাবে কাজ হয়</h2>
            <ol className={"mt-10 grid gap-4 sm:grid-cols-2 " + (s.steps.length > 4 ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
              {s.steps.map((st, i) => (
                <li key={st.title} className="reveal rounded-2xl border border-white/[.08] bg-ink-950 p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand text-lg font-extrabold">{i + 1}</span>
                  <h3 className="mt-4 text-base font-bold">{st.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-400">{st.text}</p>
                </li>
              ))}
            </ol>
            {isAds && (
              <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl border border-brand/30 bg-brand/10 p-6 sm:flex-row sm:items-center sm:p-8">
                <div>
                  <h3 className="text-lg font-bold">প্রতিটি টাকার হিসাব, লাইভ</h3>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-zinc-300">প্রতিটি ক্লায়েন্ট পান নিজের রিপোর্ট লিংক। খুললেই Facebook থেকে সেই মুহূর্তের খরচ আর রেজাল্ট দেখা যায়।</p>
                </div>
                <Link href="/#reports" className={btnGhost + " shrink-0 bg-ink-950/40"}>রিপোর্ট কেমন দেখুন <ArrowRight className="h-4 w-4" /></Link>
              </div>
            )}
          </div>
        </section>

        {/* FAQ */}
        <section className={container + " grid gap-10 py-20 sm:py-24 lg:grid-cols-[.8fr_1.2fr]"}>
          <div>
            <Eyebrow>প্রশ্নোত্তর</Eyebrow>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{s.title} নিয়ে সাধারণ প্রশ্ন</h2>
          </div>
          <div className="divide-y divide-white/[.08] rounded-2xl border border-white/[.08] bg-white/[.02]">
            {s.faq.map((f, i) => (
              <details key={f.q} className="group px-6" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-left text-base font-semibold [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <Plus className="h-5 w-5 shrink-0 text-brand transition group-open:rotate-45" />
                </summary>
                <p className="pb-6 text-[15px] leading-relaxed text-zinc-400">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA + office */}
        <section className={container + " pb-16"}>
          <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="relative overflow-hidden rounded-3xl border border-brand/30 bg-gradient-to-br from-brand/30 via-ink-800 to-ink-950 px-7 py-12 sm:px-12">
              <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{s.title} নিয়ে কথা বলতে চান?</h2>
              <p className="mt-3 max-w-lg text-zinc-300">আপনার ব্যবসা আর কী দরকার জানান। আমরা পরিকল্পনা আর খরচ জানিয়ে দেব।</p>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className={btnPrimary + " mt-7 h-14 text-base"}><WhatsAppIcon className="h-5 w-5" /> WhatsApp-এ মেসেজ দিন</a>
              )}
            </div>
            <OfficeCard />
          </div>
        </section>

        {/* Other services */}
        <section className="border-t border-white/5">
          <div className={container + " py-16"}>
            <h2 className="text-xl font-bold">আরও সার্ভিস</h2>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {others.map((o) => {
                const OI = o.icon;
                return (
                  <Link key={o.slug} href={`/services/${o.slug}`} className="group rounded-2xl border border-white/[.08] bg-white/[.02] p-5 transition hover:-translate-y-0.5 hover:border-brand/40">
                    <OI className="h-6 w-6 text-brand" />
                    <p className="mt-4 font-bold">{o.title}</p>
                    <p className="mt-1 line-clamp-2 text-sm text-zinc-400">{o.text}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <SiteActions auditHref="/#audit" />
      <SiteFooter />
    </div>
  );
}
