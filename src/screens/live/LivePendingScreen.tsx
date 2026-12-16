"use client";

import { PlugZap, RefreshCw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, cn, PageHeader, StatusBadge, Table } from "@/components/ui";
import { connectMeta, syncMetaNow, type SyncResult } from "@/lib/actions/meta";
import type { AdAccountRow, MetaStatus, SyncRunRow } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";

/** Meta connection page: connect Facebook, see the ad accounts, run a sync. */
export function LiveMetaScreen({
  status, adAccounts, adminEmail,
}: { status: MetaStatus | null; adAccounts: AdAccountRow[]; adminEmail: string }) {
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<SyncResult | null>(null);
  const notice = noticeFor(params.get("connected"), params.get("accounts"), params.get("error"));
  const connected = status?.status === "active";
  const nonUsd = adAccounts.filter((a) => a.currency && a.currency.toUpperCase() !== "USD");

  return (
    <AdminShell active="meta" adminEmail={adminEmail}>
      <PageHeader title="Meta connection" subtitle="Connect Facebook once. Campaign results then update every hour." />

      {notice && (
        <div role="status" className={cn("mb-4 rounded-lg px-4 py-3 text-sm ring-1", notice.ok ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/20" : "bg-red-500/10 text-red-300 ring-red-500/20")}>
          {notice.text}
        </div>
      )}

      <Card className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <PlugZap className={cn("mt-1 h-6 w-6 shrink-0", connected ? "text-emerald-400" : "text-brand")} />
        <div className="flex-1">
          {!status && (
            <>
              <h2 className="font-semibold text-white">Not connected</h2>
              <p className="mt-1 text-sm text-zinc-400">
                Click the button and log in with the Facebook account that can see your clients&apos; ad accounts.
                We only ask for permission to read ad results (ads_read). The login key is kept on the server, never in the browser.
              </p>
            </>
          )}
          {status && (
            <>
              <h2 className="flex items-center gap-2 font-semibold text-white">
                {connected ? "Connected" : "Connection needs attention"}
                <StatusBadge status={connected ? "active" : "failed"} />
              </h2>
              <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div><dt className="inline text-zinc-500">Facebook account: </dt><dd className="inline text-zinc-200">{status.metaUserName || "—"}</dd></div>
                <div><dt className="inline text-zinc-500">Connected: </dt><dd className="inline text-zinc-200">{fmt.dateTime(status.connectedAt)}</dd></div>
                <div><dt className="inline text-zinc-500">Login valid until: </dt><dd className="inline text-zinc-200">{status.tokenExpiresAt ? fmt.dateTime(status.tokenExpiresAt) : "No expiry given"}</dd></div>
                <div><dt className="inline text-zinc-500">Last checked: </dt><dd className="inline text-zinc-200">{status.lastCheckedAt ? fmt.dateTime(status.lastCheckedAt) : "—"}</dd></div>
              </dl>
              {status.lastError && <p className="mt-2 text-sm text-red-400">{status.lastError}</p>}
              {connected && status.expiresSoon && (
                <p className="mt-2 text-sm text-amber-300">The Facebook login expires soon. Click &quot;Connect again&quot; to renew it.</p>
              )}
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={connectMeta}>
              <ConnectButton label={status ? "Connect again" : "Connect Facebook"} />
            </form>
            {connected && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => start(async () => { setResult(null); setResult(await syncMetaNow()); })}
              >
                <RefreshCw className={cn("h-4 w-4", pending && "animate-spin")} /> {pending ? "Syncing…" : "Sync now"}
              </Button>
            )}
          </div>
          {result && (
            <p role="status" className={cn("mt-3 text-sm", !result.ok ? "text-red-400" : result.message.includes("problems") ? "text-amber-300" : "text-emerald-300")}>
              {result.ok ? result.message : result.error}
            </p>
          )}
        </div>
      </Card>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-400">Ad accounts this login can see</h2>
      <Card>
        {adAccounts.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">No ad accounts yet. They appear here after you connect.</p>
        ) : (
          <Table head={["Name", "Ad account ID", "Currency", "Time zone", "Campaigns"]}>
            {adAccounts.map((a) => (
              <tr key={a.id}>
                <td className="text-white">{a.name || "—"}</td>
                <td className="font-mono text-xs text-zinc-300">{a.metaAdAccountId}</td>
                <td className={a.currency.toUpperCase() === "USD" ? "text-zinc-400" : "font-semibold text-amber-300"}>{a.currency}</td>
                <td className="text-zinc-400">{a.timezoneName || "—"}</td>
                <td className="text-zinc-300">{a.campaignCount}</td>
              </tr>
            ))}
          </Table>
        )}
        {nonUsd.length > 0 && (
          <p className="mt-3 text-xs text-amber-300">
            Reports show spend in USD. Accounts in another currency ({nonUsd.map((a) => a.currency).join(", ")}) will show their own
            currency&apos;s numbers under a $ sign, so double-check before sharing those reports.
          </p>
        )}
      </Card>
    </AdminShell>
  );
}

function ConnectButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Opening Facebook…" : label}</Button>;
}

function noticeFor(connected: string | null, accounts: string | null, error: string | null): { ok: boolean; text: string } | null {
  if (connected === "1") {
    const n = Number(accounts ?? "0");
    return { ok: true, text: `Facebook is connected. ${n} ad account${n === 1 ? "" : "s"} found. Click "Sync now" to pull results, or wait for the hourly update.` };
  }
  switch (error) {
    case "denied": return { ok: false, text: "Facebook login was cancelled. Nothing was changed." };
    case "permission": return { ok: false, text: "Facebook did not give permission to read ad results (ads_read). Please connect again and allow it." };
    case "failed": return { ok: false, text: "Facebook connection failed. Please try again. If it keeps failing, check the Meta app settings." };
    case "expired": return { ok: false, text: "That connect attempt expired. Please click Connect again." };
    case "setup": return { ok: false, text: "The Meta app settings are not finished yet: META_APP_ID and META_APP_SECRET must be added in Supabase (Edge Functions → Secrets). Nothing was changed." };
    case "start": return { ok: false, text: "Could not start the Facebook connection. Please try again." };
    default: return null;
  }
}

export function LiveSyncScreen({ runs, adminEmail }: { runs: SyncRunRow[]; adminEmail: string }) {
  return (
    <AdminShell active="sync" adminEmail={adminEmail}>
      <PageHeader title="Sync" subtitle="History of Meta data updates. Results update automatically every hour once Facebook is connected." />
      <Card>
        {runs.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">No sync has run yet.</p>
        ) : (
          <Table head={["Started", "Trigger", "Status", "Campaigns", "Error"]}>
            {runs.map((r) => (
              <tr key={r.id}>
                <td className="text-zinc-300">{fmt.dateTime(r.startedAt)}</td>
                <td className="text-zinc-400">{r.trigger}</td>
                <td><StatusBadge status={r.status} /></td>
                <td className="text-zinc-300">{r.campaignsSynced}</td>
                <td className="max-w-xs truncate text-xs text-zinc-500">{r.error ?? ""}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </AdminShell>
  );
}
