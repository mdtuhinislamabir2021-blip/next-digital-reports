"use client";

import { CheckCircle2, Eye, EyeOff, Loader2, Lock, PlugZap } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, PageHeader, Toast, useToast } from "@/components/ui";
import { fmt } from "@/lib/metrics";
import { mockAdAccounts, mockMetaConnection as m, mockShellAccount } from "@/lib/mock/data";

export function MetaScreen() {
  const [show, setShow] = useState(false);
  const [testing, setTesting] = useState(false);
  const { toast, show: notify } = useToast();

  const rows: [string, string][] = [
    ["Token type", m.tokenType],
    ["Token", `•••• •••• ${m.tokenLast4}  (encrypted at rest)`],
    ["Permissions", m.permissions.join(", ")],
    ["API version", m.apiVersion],
    ["Connected", fmt.dateTime(m.connectedAt)],
  ];

  return (
    <AdminShell active="meta" prototype account={mockShellAccount}>
      <PageHeader title="Meta connection" subtitle="The ad account the platform reads campaign insights from." />
      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0866FF]/15 text-[#4d8dff]"><PlugZap className="h-5 w-5" /></span>
            <div>
              <div className="font-semibold text-white">Meta Marketing API</div>
              <div className="flex items-center gap-1.5 text-sm text-emerald-400"><CheckCircle2 className="h-4 w-4" /> Connected</div>
            </div>
          </div>
          <dl className="mt-6 divide-y divide-white/[.05] text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="grid grid-cols-3 gap-4 py-3">
                <dt className="text-zinc-500">{k}</dt>
                <dd className="col-span-2 break-words text-zinc-200">{v}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-6 text-sm font-semibold text-white">Ad accounts this token can read</h3>
          <ul className="mt-2 divide-y divide-white/[.05] text-sm">
            {mockAdAccounts.map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-4 py-2.5">
                <span className="text-zinc-200">{a.name}</span>
                <span className="font-mono text-xs text-zinc-500">{a.metaAdAccountId} · {a.currency}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              variant="secondary"
              disabled={testing}
              onClick={() => { setTesting(true); setTimeout(() => { setTesting(false); notify("Connection OK: ad account readable"); }, 1000); }}
            >
              {testing && <Loader2 className="h-4 w-4 animate-spin" />} Test connection
            </Button>
            <Button variant="danger">Disconnect</Button>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h2 className="font-semibold text-white">Add ad account or replace token</h2>
          <p className="mt-1 text-sm text-zinc-400">Use a System User token with ads_read from Meta Business Settings.</p>
          <form className="mt-5 space-y-4" onSubmit={(e) => { e.preventDefault(); notify("Prototype: token not sent anywhere"); }}>
            <Field label="Ad account ID"><input className={inputCls + " font-mono"} defaultValue={m.adAccountId} /></Field>
            <Field label="Access token">
              <div className="relative">
                <input className={inputCls + " pr-11 font-mono"} type={show ? "text" : "password"} placeholder="EAAG…" autoComplete="off" />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-1 top-1/2 -translate-y-1/2 rounded-md p-2 text-zinc-500 hover:text-white" aria-label={show ? "Hide token" : "Show token"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Button type="submit" className="w-full">Validate and save</Button>
          </form>
          <div className="mt-5 flex gap-2 rounded-lg bg-white/[.03] p-3 text-xs text-zinc-400">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            The token goes straight to the server, is encrypted with AES-256-GCM, and is never sent back to any browser.
          </div>
        </Card>
      </div>
      <Toast message={toast} />
    </AdminShell>
  );
}
