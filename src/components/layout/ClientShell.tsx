import type { ReactNode } from "react";
import { BrandFooter, BrandStripe } from "@/components/Brand";
import { PrototypeBanner } from "@/components/ui";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";

export function ClientShell({
  children, right, banner = true, footerContacts = true,
}: { children: ReactNode; right?: ReactNode; banner?: boolean; footerContacts?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      {banner && <PrototypeBanner />}
      <BrandStripe />
      <header className="border-b border-brand/20 bg-ink-950">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-4">
            <Logo />
            <span className="hidden truncate border-l border-white/10 pl-4 text-xs font-medium text-zinc-400 md:inline">{BRAND.tagline}</span>
          </div>
          {right}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      <BrandFooter contacts={footerContacts} />
    </div>
  );
}
