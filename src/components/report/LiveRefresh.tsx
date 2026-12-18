"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { cn } from "@/components/ui";
import { fmt } from "@/lib/metrics";

/** While the report is open, ask for fresh Meta numbers this often. */
const EVERY_MS = 60_000;

/**
 * Keeps an open client report live: as soon as the page opens, and then
 * every minute while it is on screen, the server re-reads this campaign from
 * Meta. When something new arrived the page re-renders with it. Nothing
 * secret is in the browser: it only calls /r/<token>/refresh, which checks
 * the report session cookie on the server.
 */
export function LiveRefresh({ token, lastSyncedAt, className }: { token: string; lastSyncedAt: string | null; className?: string }) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [rendering, startTransition] = useTransition();
  const busy = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let stopped = false;

    async function tick() {
      if (stopped || busy.current || document.visibilityState !== "visible") return;
      busy.current = true;
      setChecking(true);
      try {
        const res = await fetch(`/r/${encodeURIComponent(token)}/refresh`, { method: "POST", cache: "no-store" });
        const body = (await res.json().catch(() => ({}))) as { updated?: boolean };
        if (!stopped && body.updated) startTransition(() => router.refresh());
      } catch {
        /* offline: the numbers on screen stay, and we try again next minute */
      } finally {
        busy.current = false;
        if (!stopped) setChecking(false);
      }
    }
    function schedule() {
      timer = setTimeout(async () => {
        await tick();
        if (!stopped) schedule();
      }, EVERY_MS);
    }
    const onVisible = () => { if (document.visibilityState === "visible") void tick(); };

    void tick();
    schedule();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [token, router]);

  const working = checking || rendering;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-zinc-400", className)} aria-live="polite">
      {working ? (
        <RefreshCw className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden />
      ) : (
        <span className="relative flex h-2 w-2" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
        </span>
      )}
      <span>
        {working ? "Facebook থেকে নতুন তথ্য আনা হচ্ছে…" : <>লাইভ{lastSyncedAt ? ` · আপডেট ${fmt.dateTime(lastSyncedAt)}` : ""}</>}
      </span>
    </span>
  );
}
