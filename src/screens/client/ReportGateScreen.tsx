"use client";

import { AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ContactButtons } from "@/components/Brand";
import { ClientShell } from "@/components/layout/ClientShell";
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
      setError(body.error ?? "Something went wrong. Please try again.");
    } catch {
      setError("Network error. Please check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <ClientShell banner={false}>
      <div className="mx-auto grid max-w-5xl items-center gap-10 py-6 lg:grid-cols-2 lg:py-16">
        <div>
          <p className="text-sm font-semibold text-brand">Campaign performance report</p>
          <h1 className="mt-3 text-[34px] font-extrabold leading-[1.05] tracking-tight sm:text-[44px]">
            Welcome, {clientName}.
          </h1>
          <p className="mt-4 max-w-md text-zinc-400">
            Enter the Facebook Campaign ID your Next Digital manager shared with you to view your results.
            No Facebook login needed.
          </p>
          <div className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Private link. You can only see your own campaign.
          </div>
        </div>
        <form className="rounded-2xl border border-white/[.07] bg-ink-800 p-6 sm:p-8" onSubmit={submit}>
          <Field label="Campaign ID">
            <input
              className={inputCls + " h-12 font-mono text-base"}
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 120210000000000"
              value={value}
              maxLength={40}
              onChange={(e) => { setValue(e.target.value); setError(null); }}
              required
            />
          </Field>
          {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
          <Button type="submit" className="mt-5 h-12 w-full text-base" disabled={pending}>
            {pending ? "Checking…" : <>View my report <ArrowRight className="h-4 w-4" /></>}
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
        <h1 className="mt-4 text-2xl font-bold">This report link is not active</h1>
        <p className="mt-2 text-zinc-400">It may have expired or been revoked. Please contact your Next Digital account manager.</p>
        <ContactButtons className="mt-6 justify-center" context="my report link" />
      </div>
    </ClientShell>
  );
}
