"use client";

import { useEffect, useState } from "react";

/**
 * Short "Next Digital" splash when the site is opened as an installed app.
 * Shown once per app launch (sessionStorage), never in a normal browser tab.
 */
export function AppSplash() {
  const [phase, setPhase] = useState<"off" | "on" | "fade">("off");

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches
      || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    // /install sends the app straight on to /admin, so show the splash on the next page.
    if (!standalone || sessionStorage.getItem("nd-splash") || location.pathname === "/install") return;
    sessionStorage.setItem("nd-splash", "1");
    const t0 = setTimeout(() => setPhase("on"), 0);
    const t1 = setTimeout(() => setPhase("fade"), 1100);
    const t2 = setTimeout(() => setPhase("off"), 1500);
    return () => { clearTimeout(t0); clearTimeout(t1); clearTimeout(t2); };
  }, []);

  if (phase === "off") return null;
  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-5 bg-ink-950 transition-opacity duration-400 ${phase === "fade" ? "opacity-0" : "opacity-100"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/next-digital-logo.png" alt="" className="w-64 max-w-[70vw]" />
      <div className="h-1 w-24 overflow-hidden rounded-full bg-white/10"><div className="h-full w-1/2 animate-pulse rounded-full bg-brand" /></div>
    </div>
  );
}
