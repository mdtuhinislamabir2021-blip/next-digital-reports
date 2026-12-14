import type { ReactNode } from "react";
import { PrototypeBanner } from "@/components/ui";
import { Logo } from "@/components/ui/Logo";

export function ClientShell({ children, right, banner = true }: { children: ReactNode; right?: ReactNode; banner?: boolean }) {
  return (
    <div className="flex min-h-screen flex-col">
      {banner && <PrototypeBanner />}
      <header className="border-b border-white/[.06] bg-ink-950">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Logo />
          {right}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
      <footer className="border-t border-white/[.06] py-6 text-center text-xs text-zinc-600">
        Report prepared by Next Digital · Data source: Meta Ads
      </footer>
    </div>
  );
}
