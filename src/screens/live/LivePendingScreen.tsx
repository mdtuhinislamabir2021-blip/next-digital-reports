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
      <PageHeader title="Meta সংযোগ" subtitle="একবার Facebook সংযোগ করুন। এরপর প্রতি ঘণ্টায় ক্যাম্পেইনের ফলাফল আপডেট হবে।" />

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
              <h2 className="font-semibold text-white">সংযুক্ত নয়</h2>
              <p className="mt-1 text-sm text-zinc-400">
                বাটনে ক্লিক করে সেই Facebook অ্যাকাউন্টে লগইন করুন, যেটা দিয়ে ক্লায়েন্টদের অ্যাড অ্যাকাউন্ট দেখা যায়।
                আমরা শুধু বিজ্ঞাপনের ফলাফল পড়ার অনুমতি (ads_read) চাই। লগইন কী সার্ভারে থাকে, কখনো ব্রাউজারে নয়।
              </p>
            </>
          )}
          {status && (
            <>
              <h2 className="flex items-center gap-2 font-semibold text-white">
                {connected ? "সংযুক্ত" : "সংযোগে সমস্যা আছে"}
                <StatusBadge status={connected ? "active" : "failed"} />
              </h2>
              <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                <div><dt className="inline text-zinc-500">Facebook অ্যাকাউন্ট: </dt><dd className="inline text-zinc-200">{status.metaUserName || "—"}</dd></div>
                <div><dt className="inline text-zinc-500">সংযোগের সময়: </dt><dd className="inline text-zinc-200">{fmt.dateTime(status.connectedAt)}</dd></div>
                <div><dt className="inline text-zinc-500">লগইনের মেয়াদ: </dt><dd className="inline text-zinc-200">{status.tokenExpiresAt ? fmt.dateTime(status.tokenExpiresAt) : "মেয়াদ দেওয়া নেই"}</dd></div>
                <div><dt className="inline text-zinc-500">শেষ যাচাই: </dt><dd className="inline text-zinc-200">{status.lastCheckedAt ? fmt.dateTime(status.lastCheckedAt) : "—"}</dd></div>
              </dl>
              {status.lastError && <p className="mt-2 text-sm text-red-400">{status.lastError}</p>}
              {connected && status.expiresSoon && (
                <p className="mt-2 text-sm text-amber-300">Facebook লগইনের মেয়াদ শিগগিরই শেষ হবে। নতুন করতে &quot;আবার সংযোগ করুন&quot; চাপুন।</p>
              )}
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <form action={connectMeta}>
              <ConnectButton label={status ? "আবার সংযোগ করুন" : "Facebook সংযোগ করুন"} />
            </form>
            {connected && (
              <Button
                variant="secondary"
                disabled={pending}
                onClick={() => start(async () => { setResult(null); setResult(await syncMetaNow()); })}
              >
                <RefreshCw className={cn("h-4 w-4", pending && "animate-spin")} /> {pending ? "সিঙ্ক হচ্ছে…" : "এখনই সিঙ্ক করুন"}
              </Button>
            )}
          </div>
          {result && (
            <p role="status" className={cn("mt-3 text-sm", !result.ok ? "text-red-400" : result.message.includes("সমস্যা") ? "text-amber-300" : "text-emerald-300")}>
              {result.ok ? result.message : result.error}
            </p>
          )}
        </div>
      </Card>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-zinc-400">এই লগইনে দেখা যায় এমন অ্যাড অ্যাকাউন্ট</h2>
      <Card>
        {adAccounts.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">এখনো কোনো অ্যাড অ্যাকাউন্ট নেই। সংযোগের পর এখানে দেখা যাবে।</p>
        ) : (
          <Table head={["নাম", "অ্যাড অ্যাকাউন্ট আইডি", "মুদ্রা", "টাইম জোন", "ক্যাম্পেইন"]}>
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
            রিপোর্টে খরচ USD-তে দেখানো হয়। অন্য মুদ্রার অ্যাকাউন্টের ({nonUsd.map((a) => a.currency).join(", ")}) সংখ্যা $ চিহ্নের সাথে
            দেখাবে, তাই সেই রিপোর্ট পাঠানোর আগে মিলিয়ে নিন।
          </p>
        )}
      </Card>
    </AdminShell>
  );
}

function ConnectButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" disabled={pending}>{pending ? "Facebook খুলছে…" : label}</Button>;
}

function noticeFor(connected: string | null, accounts: string | null, error: string | null): { ok: boolean; text: string } | null {
  if (connected === "1") {
    const n = Number(accounts ?? "0");
    return { ok: true, text: `Facebook সংযুক্ত হয়েছে। ${n}টি অ্যাড অ্যাকাউন্ট পাওয়া গেছে। ফলাফল আনতে "এখনই সিঙ্ক করুন" চাপুন, অথবা প্রতি ঘণ্টার আপডেটের জন্য অপেক্ষা করুন।` };
  }
  switch (error) {
    case "denied": return { ok: false, text: "Facebook লগইন বাতিল করা হয়েছে। কিছুই বদলায়নি।" };
    case "permission": return { ok: false, text: "Facebook বিজ্ঞাপনের ফলাফল পড়ার অনুমতি (ads_read) দেয়নি। আবার সংযোগ করে অনুমতি দিন।" };
    case "failed": return { ok: false, text: "Facebook সংযোগ ব্যর্থ হয়েছে। আবার চেষ্টা করুন। বারবার হলে Meta অ্যাপের সেটিংস দেখুন।" };
    case "expired": return { ok: false, text: "সংযোগের চেষ্টার মেয়াদ শেষ। আবার সংযোগ করুন চাপুন।" };
    case "setup": return { ok: false, text: "Meta অ্যাপের সেটিংস এখনো শেষ হয়নি: Supabase-এ (Edge Functions → Secrets) META_APP_ID আর META_APP_SECRET যোগ করতে হবে। কিছুই বদলায়নি।" };
    case "start": return { ok: false, text: "Facebook সংযোগ শুরু করা যায়নি। আবার চেষ্টা করুন।" };
    default: return null;
  }
}

export function LiveSyncScreen({ runs, adminEmail }: { runs: SyncRunRow[]; adminEmail: string }) {
  return (
    <AdminShell active="sync" adminEmail={adminEmail}>
      <PageHeader title="সিঙ্ক" subtitle="Meta থেকে তথ্য আপডেটের ইতিহাস। Facebook সংযুক্ত থাকলে প্রতি ঘণ্টায় নিজে থেকেই আপডেট হয়।" />
      <Card>
        {runs.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">এখনো কোনো সিঙ্ক হয়নি।</p>
        ) : (
          <Table head={["শুরু", "কীভাবে", "অবস্থা", "ক্যাম্পেইন", "সমস্যা"]}>
            {runs.map((r) => (
              <tr key={r.id}>
                <td className="text-zinc-300">{fmt.dateTime(r.startedAt)}</td>
                <td className="text-zinc-400">{r.trigger === "cron" ? "স্বয়ংক্রিয়" : r.trigger === "manual" ? "নিজে চালানো" : r.trigger}</td>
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
