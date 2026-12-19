"use client";

import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { WhatsAppIcon } from "@/components/WhatsAppIcon";

type NavItem = { href: string; label: string };

/** Offset for the sticky header when jumping to a section. */
const HEADER_OFFSET = 72;

function scrollToHash(hash: string) {
  const el = hash === "#top" ? document.body : document.querySelector(hash);
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const y = hash === "#top" ? 0 : el.getBoundingClientRect().top + window.scrollY - HEADER_OFFSET;
  window.scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
  history.replaceState(null, "", hash === "#top" ? window.location.pathname : hash);
}

/** Sticky homepage header: smooth section links, active-section highlight, mobile menu. */
export function HomeHeader({ nav, whatsapp }: { nav: NavItem[]; whatsapp: string | null }) {
  const [open, setOpen] = useState(false);
  const onHome = nav.every((n) => n.href.startsWith("#"));
  const [active, setActive] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
      // The active section is the last one whose top has passed under the header.
      let current: string | null = null;
      for (const n of nav) {
        if (!n.href.startsWith("#")) continue;
        const el = document.querySelector(n.href);
        if (el && el.getBoundingClientRect().top - HEADER_OFFSET - 40 <= 0) current = n.href;
      }
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      setActive(atBottom && nav[nav.length - 1].href.startsWith("#") ? nav[nav.length - 1].href : current);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); };
  }, [nav]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    setOpen(false);
    // Links to another page (e.g. "/#services" from a service page) just navigate.
    if (!href.startsWith("#")) return;
    e.preventDefault();
    // Let the mobile panel close first so the page height is final.
    requestAnimationFrame(() => scrollToHash(href));
  };

  const linkCls = (href: string) =>
    "relative text-sm font-medium transition " + (active === href ? "text-white" : "text-zinc-400 hover:text-white");

  return (
    <header className={"sticky top-0 z-50 border-b bg-ink-950/85 backdrop-blur-xl transition-shadow " + (scrolled ? "border-white/10 shadow-[0_8px_30px_-12px_rgba(0,0,0,.8)]" : "border-white/5")}>
      <div aria-hidden="true" className="h-0.5 w-full bg-gradient-to-r from-brand-600 via-brand to-brand-600" />
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5 sm:px-8">
        <a href={onHome ? "#top" : "/"} onClick={(e) => go(e, onHome ? "#top" : "/")} aria-label={onHome ? "Next Digital, উপরে যান" : "Next Digital হোমপেজ"}><Logo className="!h-8 sm:!h-9" /></a>

        <nav aria-label="মূল মেনু" className="hidden items-center gap-8 lg:flex">
          {nav.map((n) => (
            <a key={n.href} href={n.href} onClick={(e) => go(e, n.href)} aria-current={active === n.href ? "true" : undefined} className={linkCls(n.href)}>
              {n.label}
              <span aria-hidden="true" className={"absolute -bottom-[22px] left-0 h-0.5 w-full rounded bg-brand transition-opacity " + (active === n.href ? "opacity-100" : "opacity-0")} />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="hidden h-10 items-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-600 sm:inline-flex">
              <WhatsAppIcon className="h-4 w-4" /> ফ্রি পরামর্শ
            </a>
          )}
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="home-mobile-menu"
            aria-label={open ? "মেনু বন্ধ করুন" : "মেনু খুলুন"}
            className="flex h-10 w-10 items-center justify-center rounded-lg ring-1 ring-white/10 transition hover:bg-white/5 lg:hidden"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="home-mobile-menu" aria-label="মোবাইল মেনু" className="border-t border-white/5 bg-ink-950 px-5 pb-5 pt-2 lg:hidden">
          {nav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              onClick={(e) => go(e, n.href)}
              className={"flex items-center justify-between border-b border-white/5 py-4 text-base font-medium " + (active === n.href ? "text-brand" : "text-zinc-200")}
            >
              {n.label}
              <span aria-hidden="true" className="text-zinc-600">›</span>
            </a>
          ))}
          {whatsapp && (
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="mt-5 flex h-12 items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white">
              <WhatsAppIcon className="h-5 w-5" /> ফ্রি পরামর্শ নিন
            </a>
          )}
        </nav>
      )}
    </header>
  );
}
