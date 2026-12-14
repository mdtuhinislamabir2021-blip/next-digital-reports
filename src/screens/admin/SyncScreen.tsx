"use client";

import { Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import { fmt } from "@/lib/metrics";
import { mockSyncRuns, mockShellAccount } from "@/lib/mock/data";
import type { SyncRun } from "@/lib/types";

export function SyncScreen() {
  const [runs, setRuns] = useState<SyncRun[]>(mockSyncRuns);
  const [busy, setBusy] = useState(false);
  const { toast, show } = useToast();

  const syncNow = () => {
    setBusy(true);
    const start = new Date().toISOString();
    setTimeout(() => {
      setRuns((r) => [{ id: `sr_${Date.now()}`, startedAt: start, finishedAt: new Date().toISOString(), status: "success", campaignsSynced: 5 }, ...r]);
      setBusy(false);
      show("Sync finished (simulated)");
    }, 1600);
  };

  const secs = (r: SyncRun) => Math.round((+new Date(r.finishedAt) - +new Date(r.startedAt)) / 1000);

  return (
    <AdminShell active="sync" prototype account={mockShellAccount}>
      <PageHeader
        title="Sync"
        subtitle="Insights are pulled from Meta every 3 hours. The last 7 days are refreshed each run to catch late attribution."
        action={
          <Button onClick={syncNow} disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {busy ? "Syncing…" : "Sync now"}
          </Button>
        }
      />
      <Card>
        <Table head={["Started", "Duration", "Campaigns", "Status", "Notes"]}>
          {runs.map((r) => (
            <tr key={r.id}>
              <td className="text-white">{fmt.dateTime(r.startedAt)}</td>
              <td className="text-zinc-400">{secs(r)}s</td>
              <td className="text-zinc-300">{r.campaignsSynced}</td>
              <td><StatusBadge status={r.status} /></td>
              <td className="max-w-xs text-xs text-zinc-500">{r.error ?? "—"}</td>
            </tr>
          ))}
        </Table>
      </Card>
      <Toast message={toast} />
    </AdminShell>
  );
}
