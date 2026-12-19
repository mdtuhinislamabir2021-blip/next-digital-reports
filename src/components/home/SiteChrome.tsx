import { ArrowUpRight, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";
import { addressLines, BRAND, facebookLink, mapsLink, messengerLink, whatsappLink } from "@/lib/brand";
import { SERVICES } from "@/lib/services";

const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";
const linkCls = "inline-flex items-center gap-2 text-zinc-400 transition hover:text-white";

/** Phone number for display, e.g. +880 1789-243095. */
export function displayPhone(): string | null {
  const n = BRAND.whatsappNumber.replace(/\D/g, "");
  return n.startsWith("880") && n.length === 13 ? `+880 ${n.slice(3, 7)}-${n.slice(7)}` : n ? `+${n}` : null;
}

/** Floating WhatsApp button (tablet/desktop) and the bottom action bar (phone). */
export function SiteActions({ auditHref = "#audit" }: { auditHref?: string }) {
  const wa = whatsappLink(`হ্যালো ${BRAND.name}, আমি আপনাদের সার্ভিস নিয়ে কথা বলতে চাই।`);
  return (
    <>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp-এ মেসেজ দিন" className="fixed bottom-5 right-5 z-40 hidden h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_12px_30px_-8px_rgba(37,211,102,.7)] transition hover:scale-105 sm:inline-flex">
          <WhatsAppIcon className="h-7 w-7" />
        </a>
      )}
      <div className="fixed inset-x-0 bottom-0 z-40 flex gap-2 border-t border-white/10 bg-ink-950/95 px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur sm:hidden">
        <a href={auditHref} className="inline-flex h-12 flex-1 items-center justify-center rounded-xl bg-brand text-[15px] font-semibold text-white">ফ্রি অডিট</a>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] text-[15px] font-semibold text-white">
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp
          </a>
        )}
      </div>
    </>
  );
}

/** Office card: address, hours note and a map link. */
export function OfficeCard({ className = "" }: { className?: string }) {
  const [l1, l2] = addressLines();
  return (
    <div className={"rounded-2xl border border-white/[.08] bg-white/[.03] p-6 " + className}>
      <p className="inline-flex items-center gap-2 text-sm font-semibold text-brand"><MapPin className="h-4 w-4" /> আমাদের অফিস</p>
      <address className="mt-3 text-[15px] not-italic leading-relaxed text-zinc-200">{l1}<br />{l2}</address>
      <p className="mt-3 flex items-center gap-2 text-sm text-zinc-400"><Clock className="h-4 w-4" /> আসার আগে WhatsApp-এ জানিয়ে আসুন</p>
      <a href={mapsLink()} target="_blank" rel="noopener noreferrer" className="mt-5 flex h-11 w-fit items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/5">
        Google Maps-এ দেখুন <ArrowUpRight className="h-4 w-4" />
      </a>
    </div>
  );
}

export function SiteFooter() {
  const wa = whatsappLink(`হ্যালো ${BRAND.name}, আমি আপনাদের সার্ভিস নিয়ে কথা বলতে চাই।`);
  const fb = facebookLink();
  const ms = messengerLink();
  const phone = displayPhone();
  const [l1, l2] = addressLines();
  return (
    <footer className="border-t border-white/5 bg-black/40 pb-20 sm:pb-0">
      <div className={container + " grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]"}>
        <div>
          <Logo className="!h-9" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-400">{BRAND.tagline} ডিজাইন, ওয়েব আর কন্টেন্টসহ আপনার ব্যবসার সব ডিজিটাল কাজের পার্টনার।</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">সার্ভিস</h3>
          <ul className="mt-4 space-y-2.5">
            {SERVICES.map((s) => (
              <li key={s.slug}><a href={`/services/${s.slug}`} className="text-sm text-zinc-400 transition hover:text-white">{s.title}</a></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">যোগাযোগ</h3>
          <ul className="mt-4 space-y-2.5 text-sm">
            {wa && phone && <li><a href={wa} target="_blank" rel="noopener noreferrer" className={linkCls}><WhatsAppIcon className="h-4 w-4" /> {phone}</a></li>}
            {fb && <li><a href={fb} target="_blank" rel="noopener noreferrer" className={linkCls}><ArrowUpRight className="h-4 w-4" /> Facebook পেজ</a></li>}
            {ms && <li><a href={ms} target="_blank" rel="noopener noreferrer" className={linkCls}><ArrowUpRight className="h-4 w-4" /> Messenger</a></li>}
            <li><Link href="/#audit" className={linkCls}><ArrowUpRight className="h-4 w-4" /> ফ্রি অ্যাড অডিট</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">অফিস</h3>
          <address className="mt-4 text-sm not-italic leading-relaxed text-zinc-400">{l1}<br />{l2}</address>
          <a href={mapsLink()} target="_blank" rel="noopener noreferrer" className={linkCls + " mt-3 text-sm"}><MapPin className="h-4 w-4" /> ম্যাপে দেখুন</a>
        </div>
      </div>
      <div className="border-t border-white/5">
        <div className={container + " flex flex-col items-center justify-between gap-3 py-6 text-xs text-zinc-500 sm:flex-row"}>
          <p>© {BRAND.name}. সর্বস্বত্ব সংরক্ষিত।</p>
          <a href="/login" className="transition hover:text-zinc-300">অ্যাডমিন লগইন</a>
        </div>
      </div>
    </footer>
  );
}
