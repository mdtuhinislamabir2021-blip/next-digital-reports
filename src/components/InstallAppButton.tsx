"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

// What kind of browser this is. On the server we say "app" so nothing renders there.
type Kind = "app" | "ios" | "mac" | "other";
function detect(): Kind {
  const standalone = window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "app";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)) return "ios";
  // Safari on a Mac has no install dialog either, but has File > Add to Dock.
  if (ua.includes("Macintosh") && ua.includes("Safari") && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua)) return "mac";
  return "other";
}
const noSubscribe = () => () => {};

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * "Install as app" button. On Android and computers (Chrome, Edge) it opens the
 * browser's own install dialog. On iPhone/iPad Safari there is no such dialog,
 * so it shows the two taps needed. Hidden once the site is already open as an app.
 */
export function InstallAppButton({
  className = "", variant = "button", compact = false,
  title = "এই রিপোর্টটা ফোনে অ্যাপ হিসেবে রাখুন",
  text = "পরেরবার লিংক খুঁজতে হবে না। হোম স্ক্রিনের আইকনে চাপলেই আপনার রিপোর্ট খুলবে।",
}: { className?: string; variant?: "button" | "card"; compact?: boolean; title?: string; text?: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const kind = useSyncExternalStore(noSubscribe, detect, () => "app" as const);
  const ios = kind === "ios";
  const mac = kind === "mac";
  const [justInstalled, setInstalled] = useState(false);
  const installed = kind === "app" || justInstalled;
  const [help, setHelp] = useState(false);

  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as InstallPrompt); };
    const onInstalled = () => { setInstalled(true); setPrompt(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed || (!prompt && !ios && !mac)) return null;

  const click = async () => {
    if (prompt) {
      await prompt.prompt();
      await prompt.userChoice.catch(() => null);
      setPrompt(null);
    } else {
      setHelp(true);
    }
  };

  const button = (
    <button
      type="button"
      onClick={click}
      aria-label="অ্যাপ হিসেবে ইনস্টল করুন"
      className={variant === "card"
        ? "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-brand px-4 text-sm font-semibold text-white hover:brightness-110"
        : `inline-flex items-center gap-2 rounded-lg border border-brand/40 bg-brand/10 px-3 py-2 text-xs font-semibold text-white hover:bg-brand/20 ${className}`}
    >
      <Download className={variant === "card" ? "h-4 w-4" : "h-4 w-4 text-brand"} />
      {compact ? <span className="sr-only">অ্যাপ হিসেবে ইনস্টল করুন</span> : "অ্যাপ হিসেবে ইনস্টল করুন"}
    </button>
  );

  return (
    <>
      {variant === "card" ? (
        <div className={`flex flex-col gap-4 rounded-2xl border border-brand/30 bg-gradient-to-r from-brand/[.12] to-transparent p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${className}`}>
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/15"><Smartphone className="h-5 w-5 text-brand" /></span>
            <div>
              <p className="font-bold text-white">{title}</p>
              <p className="mt-0.5 text-sm text-zinc-400">{text}</p>
            </div>
          </div>
          {button}
        </div>
      ) : button}
      {help && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={() => setHelp(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-ink-950 p-5 text-sm text-zinc-200" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">{mac ? "Mac-এ অ্যাপ হিসেবে রাখুন" : "iPhone-এ অ্যাপ হিসেবে রাখুন"}</h2>
              <button onClick={() => setHelp(false)} className="rounded-lg p-1.5 text-zinc-400" aria-label="বন্ধ করুন"><X className="h-4 w-4" /></button>
            </div>
            {mac ? (
              <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
                <li>Safari-র উপরের মেনু থেকে <b>File</b> চাপুন।</li>
                <li><b>Add to Dock…</b> চাপুন।</li>
                <li><b>Add</b> চাপুন। Dock-এ আইকন চলে আসবে।</li>
              </ol>
            ) : (
              <>
                <p className="mb-2 text-xs text-amber-300">WhatsApp থেকে খুললে আগে উপরের <b>Safari</b> / <b>Open in Safari</b> চেপে Safari-তে খুলুন।</p>
                <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
                  <li>
                    Safari-র নিচে <b>•••</b> (তিন ডট) বাটনে চাপুন, তারপর <Share className="inline h-4 w-4 align-text-bottom" /> <b>Share</b> চাপুন।
                    <span className="block text-xs text-zinc-400">পুরোনো iPhone-এ সরাসরি নিচের <Share className="inline h-3.5 w-3.5 align-text-bottom" /> বাটন থাকে।</span>
                  </li>
                  <li>
                    নিচে স্ক্রল করে <b>Add to Home Screen</b> চাপুন।
                    <span className="block text-xs text-zinc-400">না দেখলে <b>View More</b> / <b>Edit Actions</b> চেপে খুঁজুন।</span>
                  </li>
                  <li><b>Open as Web App</b> চালু রাখুন, তারপর উপরে ডান দিকে <b>Add</b> চাপুন।</li>
                </ol>
              </>
            )}
            <p className="mt-3 text-xs text-zinc-400">এরপর {mac ? "Dock" : "হোম স্ক্রিন"}-এর আইকন থেকে সরাসরি খুলতে পারবেন।</p>
          </div>
        </div>
      )}
    </>
  );
}
