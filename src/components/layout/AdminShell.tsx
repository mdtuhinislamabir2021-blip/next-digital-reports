"use client";

import {
  BarChart3, Link2, LogOut, Menu, Megaphone, PlugZap, RefreshCw, Users, X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { BrandStripe } from "@/components/Brand";
import { Logo } from "@/components/ui/Logo";
import { BRAND } from "@/lib/brand";
import { cn, PrototypeBanner } from "@/components/ui";
import { NavLink, useNav } from "@/lib/nav/NavContext";
import type { RouteKey } from "@/lib/nav/routes";

const items: { to: RouteKey; label: string; icon: typeof Users }[] = [
  { to: "admin", label: "Overview", icon: BarChart3 },
  { to: "clients", label: "Clients", icon: Users },
  { to: "campaigns", label: "Campaigns", icon: Megaphone },
  { to: "links", label: "Report links", icon: Link2 },
  { to: "meta", label: "Meta connection", icon: PlugZap },
  { to: "sync", label: "Sync", icon: RefreshCw },
];

function Nav({ active, onNavigate }: { active: RouteKey; onNavigate?: () => void }) {
  return (
    <nav className="flex flex-col gap-1" onClick={onNavigate}>
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={cn(
            "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition",
            active === to
              ? "bg-brand text-white shadow-[0_8px_24px_-10px_rgba(227,6,19,.8)]"
              : "text-zinc-400 hover:bg-white/5 hover:text-white",
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export interface ShellAccount {
  /** true = Meta connected */
  ok: boolean;
  title: string;
  subtitle?: string;
}

function AccountCard({ account }: { account: ShellAccount }) {
  return (
    <div className="rounded-xl border border-white/[.07] bg-ink-900 p-3">
      <div className="flex items-center gap-2 text-xs text-zinc-400">
        <span className={cn("h-2 w-2 rounded-full", account.ok ? "bg-emerald-400" : "bg-amber-400")} />
        {account.ok ? "Meta connected" : "Meta not connected"}
      </div>
      <div className="mt-1 truncate text-sm font-semibold text-white">{account.title}</div>
      {account.subtitle && <div className="truncate text-xs text-zinc-500">{account.subtitle}</div>}
    </div>
  );
}


const signOutCls = "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-zinc-400 hover:bg-white/5 hover:text-white";

/** Real app: POST /auth/sign-out ends the Supabase session. Preview: plain link. */
function SignOut() {
  const { mode } = useNav();
  if (mode === "preview") {
    return <NavLink to="login" className={signOutCls}><LogOut className="h-4 w-4" /> Sign out</NavLink>;
  }
  return (
    <form method="post" action="/auth/sign-out">
      <button type="submit" className={signOutCls}><LogOut className="h-4 w-4" /> Sign out</button>
    </form>
  );
}

export function AdminShell({
  active,
  children,
  prototype = false,
  account,
  adminEmail,
}: {
  active: RouteKey;
  children: ReactNode;
  /** Shows the red "mock data" banner (prototype screens only). */
  prototype?: boolean;
  account?: ShellAccount;
  adminEmail?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex min-h-screen flex-col">
      {prototype && <PrototypeBanner />}
      <BrandStripe />
      <div className="flex flex-1">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-brand/15 bg-gradient-to-b from-ink-950 via-ink-950 to-[#1a0507] p-4 lg:flex">
          <div>
            <div className="px-2 pb-6 pt-2"><Logo /></div>
            <Nav active={active} />
          </div>
          <div className="space-y-3">
            <p className="rounded-xl border border-brand/20 bg-brand/[.07] p-3 text-xs leading-relaxed text-zinc-300">
              <span className="font-bold text-brand">{BRAND.name}:</span> {BRAND.messages[0]}
            </p>
            {account && <AccountCard account={account} />}
            {adminEmail && <div className="truncate px-3 text-xs text-zinc-500" title={adminEmail}>{adminEmail}</div>}
            <SignOut />
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-brand/20 bg-ink-950/90 px-4 backdrop-blur lg:hidden">
            <Logo />
            <button onClick={() => setOpen(true)} className="rounded-lg p-2.5 text-zinc-300 hover:bg-white/5" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
          </header>
          {open && (
            <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setOpen(false)}>
              <div className="h-full w-72 bg-ink-950 p-4" onClick={(e) => e.stopPropagation()}>
                <div className="mb-6 flex items-center justify-between px-2 pt-2">
                  <Logo />
                  <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-zinc-400" aria-label="Close menu">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <Nav active={active} onNavigate={() => setOpen(false)} />
                <div className="mt-6 space-y-3">{account && <AccountCard account={account} />}<SignOut /></div>
              </div>
            </div>
          )}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
