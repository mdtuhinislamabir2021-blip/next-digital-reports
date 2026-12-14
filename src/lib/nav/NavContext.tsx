"use client";

/**
 * Navigation adapter.
 * - "app" mode: real Next.js routes (used by `npm run dev` and production).
 * - "preview" mode: hash routes (#clients, #client-report …) so the prototype
 *   can be hosted as one static page.
 * Screens only call useNav() / <NavLink>, so they work in both.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, useContext, type ReactNode } from "react";
import { routePath, type RouteKey } from "./routes";

type Mode = "app" | "preview";
const NavModeContext = createContext<Mode>("app");

export function NavProvider({ mode, children }: { mode: Mode; children: ReactNode }) {
  return <NavModeContext.Provider value={mode}>{children}</NavModeContext.Provider>;
}

export function useNav() {
  const mode = useContext(NavModeContext);
  const router = useRouter();
  const href = (r: RouteKey, token = "") => (mode === "preview" ? `#${r}` : routePath(r, token));
  const go = (r: RouteKey, token = "") => {
    if (mode === "preview") window.location.hash = r;
    else router.push(routePath(r, token));
  };
  return { mode, href, go };
}

export function NavLink({
  to,
  token,
  className,
  children,
}: {
  to: RouteKey;
  token?: string;
  className?: string;
  children: ReactNode;
}) {
  const { mode, href } = useNav();
  if (mode === "preview") return <a href={href(to, token)} className={className}>{children}</a>;
  return <Link href={href(to, token)} className={className}>{children}</Link>;
}
