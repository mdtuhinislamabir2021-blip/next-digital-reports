"use client";

import { AlertTriangle, ArrowRight, ClipboardPaste, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ContactButtons } from "@/components/Brand";
import { ClientShell } from "@/components/layout/ClientShell";
import { InstallAppButton } from "@/components/InstallAppButton";
import { Button, Field, inputCls } from "@/components/ui";

/**
 * Real client gate (no mock data). The campaign ID is checked on the server
 * by POST /api/report/verify; this screen never knows the right answer.
 */
export function ReportGateScreen({ token, clientName }: { token: string; clientName: string }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Paste the campaign ID the client copied from WhatsApp. Only the digits are kept.
  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      const digits = (text.match(/\d{6,25}/) ?? [""])[0];
      if (digits) { setValue(digits); setError(null); }
      else setError("কপি করা লেখায় কোনো ক্যাম্পেইন আইডি পাওয়া যায়নি। আইডিটা কপি করে আবার চাপুন।");
    } catch {
      setError("পেস্ট করা যায়নি। ঘরে চেপে ধরে Paste চাপুন।");
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/report/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, campaignId: value }),
      });
      if (res.ok) {
        router.push(`/r/${token}/dashboard`);
        return;
      }
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      setError(body.error ?? "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } catch {
      setError("ইন্টারনেট সংযোগে সমস্যা। সংযোগ দেখে আবার চেষ্টা করুন।");
    }
    setPending(false);
  }

  return (
    <ClientShell banner={false} right={<InstallAppButton />}>
      <div className="mx-auto grid max-w-5xl items-center gap-10 py-6 lg:grid-cols-2 lg:py-16">
        <div>
          <p className="text-sm font-semibold text-brand">ক্যাম্পেইনের ফলাফলের রিপোর্ট</p>
          <h1 className="mt-3 text-[34px] font-extrabold leading-[1.05] tracking-tight sm:text-[44px]">
            স্বাগতম, {clientName}।
          </h1>
          <p className="mt-4 max-w-md text-zinc-400">
            আপনার ফলাফল দেখতে Next Digital থেকে পাঠানো Facebook ক্যাম্পেইন আইডিটি নিচে লিখুন।
            Facebook-এ লগইন করার দরকার নেই।
          </p>
          <div className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> এটি আপনার নিজস্ব লিংক। এখানে শুধু আপনার ক্যাম্পেইন দেখা যাবে।
          </div>
        </div>
        <form className="rounded-2xl border border-white/[.07] bg-ink-800 p-6 sm:p-8" onSubmit={submit}>
          <Field label="ক্যাম্পেইন আইডি" hint="WhatsApp-এ পাঠানো আইডির মেসেজটা চেপে ধরে Copy করুন, তারপর পাশের পেস্ট বাটনে চাপুন।">
            <div className="flex gap-2">
            <input
              className={inputCls + " h-12 min-w-0 flex-1 font-mono text-base"}
              inputMode="numeric"
              autoComplete="off"
              placeholder="যেমন 120210000000000"
              value={value}
              maxLength={40}
              onChange={(e) => { setValue(e.target.value); setError(null); }}
              required
            />
            <Button type="button" variant="secondary" className="h-12 shrink-0" onClick={paste}>
              <ClipboardPaste className="h-4 w-4" /> পেস্ট
            </Button>
            </div>
          </Field>
          {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
          <Button type="submit" className="mt-5 h-12 w-full text-base" disabled={pending}>
            {pending ? "যাচাই হচ্ছে…" : <>আমার রিপোর্ট দেখুন <ArrowRight className="h-4 w-4" /></>}
          </Button>
        </form>
      </div>
    </ClientShell>
  );
}

export function ReportInactiveScreen() {
  return (
    <ClientShell banner={false}>
      <div className="mx-auto max-w-md py-16 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-brand" />
        <h1 className="mt-4 text-2xl font-bold">এই রিপোর্ট লিংকটি এখন চালু নেই</h1>
        <p className="mt-2 text-zinc-400">লিংকটির মেয়াদ শেষ হয়েছে বা বাতিল করা হয়েছে। অনুগ্রহ করে Next Digital-এর সাথে যোগাযোগ করুন।</p>
        <ContactButtons className="mt-6 justify-center" context="আমার রিপোর্ট লিংক" />
      </div>
    </ClientShell>
  );
}
