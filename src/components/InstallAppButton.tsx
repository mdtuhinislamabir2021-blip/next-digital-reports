"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";

// What kind of browser this is. On the server we say "app" so nothing renders there.
function detect(): "app" | "ios" | "other" {
  const standalone = window.matchMedia("(display-mode: standalone)").matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "app";
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1) ? "ios" : "other";
}
const noSubscribe = () => () => {};

type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * "Install as app" button. On Android and computers (Chrome, Edge) it opens the
 * browser's own install dialog. On iPhone/iPad Safari there is no such dialog,
 * so it shows the two taps needed. Hidden once the site is already open as an app.
 */
export function InstallAppButton({ className = "" }: { className?: string }) {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const kind = useSyncExternalStore(noSubscribe, detect, () => "app" as const);
  const ios = kind === "ios";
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

  if (installed || (!prompt && !ios)) return null;

  const click = async () => {
    if (prompt) {
      await prompt.prompt();
      await prompt.userChoice.catch(() => null);
      setPrompt(null);
    } else {
      setHelp(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={click}
        className={`inline-flex items-center gap-2 rounded-lg border border-brand/40 bg-brand/10 px-3 py-2 text-xs font-semibold text-white hover:bg-brand/20 ${className}`}
      >
        <Download className="h-4 w-4 text-brand" /> অ্যাপ হিসেবে ইনস্টল করুন
      </button>
      {help && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-4 sm:items-center" onClick={() => setHelp(false)}>
          <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-ink-950 p-5 text-sm text-zinc-200" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-white">iPhone-এ অ্যাপ হিসেবে রাখুন</h2>
              <button onClick={() => setHelp(false)} className="rounded-lg p-1.5 text-zinc-400" aria-label="বন্ধ করুন"><X className="h-4 w-4" /></button>
            </div>
            <ol className="list-decimal space-y-2 pl-5 leading-relaxed">
              <li>Safari-র নিচের <Share className="inline h-4 w-4 align-text-bottom" /> (Share) বাটনে চাপুন।</li>
              <li>নিচে স্ক্রল করে <b>Add to Home Screen</b> চাপুন।</li>
              <li>উপরে ডান দিকে <b>Add</b> চাপুন।</li>
            </ol>
            <p className="mt-3 text-xs text-zinc-400">এরপর হোম স্ক্রিনের আইকন থেকে সরাসরি খুলতে পারবেন।</p>
          </div>
        </div>
      )}
    </>
  );
}
