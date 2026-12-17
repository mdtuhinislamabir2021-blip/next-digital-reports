import { MessageCircle } from "lucide-react";
import { BRAND, facebookLink, messengerLink, whatsappLink } from "@/lib/brand";

/** Thin red brand stripe across the very top of every page. */
export function BrandStripe() {
  return <div aria-hidden="true" className="h-1 w-full bg-gradient-to-r from-brand-600 via-brand to-brand-600" />;
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 14.98L2 22l5.17-1.5A9.93 9.93 0 1 0 12.04 2zm0 18.1a8.15 8.15 0 0 1-4.16-1.14l-.3-.18-3.07.89.9-2.99-.2-.31a8.17 8.17 0 1 1 6.83 3.73zm4.48-6.11c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.55.12-.16.25-.63.8-.78.96-.14.17-.29.19-.53.06-.25-.12-1.04-.38-1.98-1.22a7.42 7.42 0 0 1-1.37-1.7c-.14-.25 0-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.41-.55-.42h-.47a.9.9 0 0 0-.65.31 2.74 2.74 0 0 0-.86 2.03c0 1.2.88 2.36 1 2.52.12.17 1.72 2.63 4.18 3.69.58.25 1.04.4 1.4.51.59.19 1.12.16 1.54.1.47-.07 1.46-.6 1.66-1.17.21-.58.21-1.07.15-1.17-.06-.11-.22-.17-.47-.29z" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}

const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

/** WhatsApp / Messenger / Facebook Page buttons. Renders nothing if none are set. */
export function ContactButtons({ context, className }: { context?: string; className?: string }) {
  const wa = whatsappLink(context ? `হ্যালো ${BRAND.name}, ${context} নিয়ে আমার একটা প্রশ্ন আছে।` : `হ্যালো ${BRAND.name}!`);
  const ms = messengerLink();
  const fb = facebookLink();
  if (!wa && !ms && !fb) return null;
  return (
    <div className={"flex flex-wrap gap-2 " + (className ?? "")}>
      {wa && (
        <a href={wa} target="_blank" rel="noopener noreferrer" className={btn + " bg-brand text-white shadow-[0_8px_24px_-8px_rgba(227,6,19,.6)] hover:bg-brand-600"}>
          <WhatsAppIcon className="h-4 w-4" /> WhatsApp-এ মেসেজ দিন
        </a>
      )}
      {ms && (
        <a href={ms} target="_blank" rel="noopener noreferrer" className={btn + " bg-white text-ink-900 hover:bg-zinc-200"}>
          <MessageCircle className="h-4 w-4" /> Messenger
        </a>
      )}
      {fb && (
        <a href={fb} target="_blank" rel="noopener noreferrer" className={btn + " bg-white/[.06] text-white ring-1 ring-white/10 hover:bg-white/10"}>
          <FacebookIcon className="h-4 w-4" /> আমাদের Facebook পেজ
        </a>
      )}
    </div>
  );
}

/** Red call-to-action band with a company message and contact buttons. */
export function BrandMessageBand({ message = BRAND.messages[2], context }: { message?: string; context?: string }) {
  return (
    <section className="relative overflow-hidden rounded-2xl border border-brand/30 bg-gradient-to-br from-brand/25 via-ink-800 to-ink-950 p-6 sm:p-8">
      <div aria-hidden="true" className="absolute -right-24 -top-24 h-64 w-64 rounded-full bg-brand/30 blur-[90px]" />
      <div className="relative flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
        <div className="max-w-xl">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-brand">{BRAND.name}</p>
          <p className="mt-2 text-lg font-bold leading-snug text-white sm:text-xl">{message}</p>
        </div>
        <ContactButtons context={context} />
      </div>
    </section>
  );
}

/** Branded footer used on client-facing pages. */
export function BrandFooter({ contacts = true }: { contacts?: boolean }) {
  return (
    <footer className="border-t border-brand/20 bg-ink-950">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-center sm:px-6 md:flex-row md:justify-between md:text-left">
        <div>
          <p className="text-sm font-bold text-white">
            Next <span className="text-brand">Digital</span> · <span className="font-medium text-zinc-400">{BRAND.tagline}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">{BRAND.messages[1]} তথ্যের উৎস: Meta Ads।</p>
        </div>
        {contacts && <ContactButtons />}
      </div>
    </footer>
  );
}
