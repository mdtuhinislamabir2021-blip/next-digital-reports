"use client";

/**
 * Single-page prototype preview (hash routing), used to publish the
 * clickable prototype as one static page. Not part of the production app;
 * production builds return 404 for /preview (see app/preview/page.tsx).
 */
import { useEffect, useState } from "react";
import { NavProvider } from "@/lib/nav/NavContext";
import { ALL_ROUTES, type RouteKey } from "@/lib/nav/routes";
import { LoginScreen } from "@/screens/LoginScreen";
import { CampaignsScreen } from "@/screens/admin/CampaignsScreen";
import { ClientsScreen } from "@/screens/admin/ClientsScreen";
import { MetaScreen } from "@/screens/admin/MetaScreen";
import { OverviewScreen } from "@/screens/admin/OverviewScreen";
import { ReportLinksScreen } from "@/screens/admin/ReportLinksScreen";
import { SyncScreen } from "@/screens/admin/SyncScreen";
import { ClientAccessScreen } from "@/screens/client/ClientAccessScreen";
import { ClientDashboardScreen } from "@/screens/client/ClientDashboardScreen";

const screens: Record<RouteKey, () => React.ReactNode> = {
  login: () => <LoginScreen />,
  admin: () => <OverviewScreen />,
  clients: () => <ClientsScreen />,
  campaigns: () => <CampaignsScreen />,
  links: () => <ReportLinksScreen />,
  meta: () => <MetaScreen />,
  sync: () => <SyncScreen />,
  "client-access": () => <ClientAccessScreen />,
  "client-report": () => <ClientDashboardScreen />,
};

const fromHash = (): RouteKey => {
  const h = window.location.hash.slice(1) as RouteKey;
  return ALL_ROUTES.includes(h) ? h : "login";
};

function PreviewSwitcher({ route }: { route: RouteKey }) {
  const views: [RouteKey, string][] = [["login", "Admin sign in"], ["admin", "Admin console"], ["client-access", "Client access"], ["client-report", "Client report"]];
  return (
    <div className="fixed bottom-3 left-1/2 z-[70] flex max-w-[calc(100vw-24px)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full border border-white/10 bg-ink-950/95 p-1 text-xs shadow-2xl backdrop-blur">
      {views.map(([r, label]) => {
        const on = r === route || (r === "admin" && ["clients", "campaigns", "links", "meta", "sync"].includes(route));
        return (
          <a key={r} href={`#${r}`} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-2 font-semibold ${on ? "bg-brand text-white" : "text-zinc-400 hover:text-white"}`}>
            {label}
          </a>
        );
      })}
    </div>
  );
}

export function PreviewApp() {
  const [route, setRoute] = useState<RouteKey | null>(null);
  useEffect(() => {
    const on = () => { setRoute(fromHash()); window.scrollTo(0, 0); };
    on();
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  if (!route) return null;
  return (
    <NavProvider mode="preview">
      {screens[route]()}
      <div className="h-20 bg-ink-900" aria-hidden="true" />
      <PreviewSwitcher route={route} />
    </NavProvider>
  );
}
