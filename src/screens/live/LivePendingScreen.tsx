"use client";

import { PlugZap } from "lucide-react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Card, PageHeader, StatusBadge, Table } from "@/components/ui";
import type { SyncRunRow } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";

/** Meta connection page: built in the Meta stage. Honest placeholder until then. */
export function LiveMetaScreen({ adminEmail }: { adminEmail: string }) {
  return (
    <AdminShell active="meta" adminEmail={adminEmail}>
      <PageHeader title="Meta connection" subtitle="Connect your Meta Business ad account to pull real campaign results." />
      <Card className="flex items-start gap-4">
        <PlugZap className="mt-1 h-6 w-6 shrink-0 text-brand" />
        <div>
          <h2 className="font-semibold text-white">Not connected yet</h2>
          <p className="mt-1 text-sm text-zinc-400">
            The secure Meta connection (System User token with ads_read, stored encrypted on the server) is the next
            stage. Nothing on this site reads from Meta until then, and no numbers are made up.
          </p>
        </div>
      </Card>
    </AdminShell>
  );
}

export function LiveSyncScreen({ runs, adminEmail }: { runs: SyncRunRow[]; adminEmail: string }) {
  return (
    <AdminShell active="sync" adminEmail={adminEmail}>
      <PageHeader title="Sync" subtitle="History of Meta data updates. Automatic sync starts with the Meta stage." />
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
