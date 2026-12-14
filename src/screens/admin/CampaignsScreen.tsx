"use client";

import { CheckCircle2, Loader2, Plus } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import { fmt } from "@/lib/metrics";
import { clientById, mockAdAccounts, mockCampaigns, mockClients, mockShellAccount } from "@/lib/mock/data";
import type { Campaign } from "@/lib/types";

type Check = "idle" | "checking" | "ok" | "bad";

export function CampaignsScreen() {
  const [campaigns, setCampaigns] = useState<Campaign[]>(mockCampaigns);
  const [open, setOpen] = useState(false);
  const [metaId, setMetaId] = useState("");
  const [check, setCheck] = useState<Check>("idle");
  const { toast, show } = useToast();

  const verify = () => {
    setCheck("checking");
    // Production: server calls GET /{campaign_id}?fields=name,status,account_id and
    // confirms the campaign belongs to the connected ad account.
    setTimeout(() => setCheck(/^\d{6,20}$/.test(metaId) ? "ok" : "bad"), 900);
  };
  const close = () => { setOpen(false); setMetaId(""); setCheck("idle"); };

  return (
    <AdminShell active="campaigns" prototype account={mockShellAccount}>
      <PageHeader
        title="Campaigns"
        subtitle="Facebook campaign IDs assigned to clients. Insights sync every 3 hours."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add campaign ID</Button>}
      />
      <Card>
        <Table head={["Campaign", "Meta campaign ID", "Ad account", "Client", "Status", "Last synced"]}>
          {campaigns.map((c) => (
            <tr key={c.id}>
              <td className="font-medium text-white">{c.name}</td>
              <td className="font-mono text-xs text-zinc-300">{c.metaCampaignId}</td>
              <td className="font-mono text-xs text-zinc-400">{mockAdAccounts.find((a) => a.id === c.adAccountId)?.metaAdAccountId}</td>
              <td className="text-zinc-300">{clientById(c.clientId)?.name ?? "—"}</td>
              <td><StatusBadge status={c.status} /></td>
              <td className="text-zinc-400">{fmt.dateTime(c.lastSyncedAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Modal open={open} onClose={close} title="Add Facebook campaign ID">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setCampaigns((cs) => [
              {
                id: `cp_${Date.now()}`,
                clientId: String(f.get("client")),
                adAccountId: String(f.get("adAccount")),
                metaCampaignId: metaId,
                name: "Fetched from Meta on save",
                objective: "OUTCOME_ENGAGEMENT",
                status: "ACTIVE",
                lastSyncedAt: new Date().toISOString(),
                lifetimeReach: 0,
              },
              ...cs,
            ]);
            close();
            show("Campaign added (prototype only, not saved)");
          }}
        >
          <Field label="Client">
            <select name="client" className={inputCls} required>
              {mockClients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Ad account" hint="Ad accounts the connected Meta token can read. Add more on the Meta connection page.">
            <select name="adAccount" className={inputCls}>
              {mockAdAccounts.map((a) => <option key={a.id} value={a.id}>{a.name} ({a.metaAdAccountId})</option>)}
            </select>
          </Field>
          <Field label="Meta campaign ID" hint="Find it in Ads Manager, Campaigns tab, ID column.">
            <div className="flex gap-2">
              <input
                className={inputCls + " font-mono"}
                inputMode="numeric"
                placeholder="120210000000000"
                value={metaId}
                onChange={(e) => { setMetaId(e.target.value.trim()); setCheck("idle"); }}
                required
              />
              <Button type="button" variant="secondary" onClick={verify} disabled={!metaId || check === "checking"}>
                {check === "checking" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Verify"}
              </Button>
            </div>
          </Field>
          {check === "ok" && (
            <div className="flex items-start gap-2 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              Found in your connected ad account. Name and status will be pulled from Meta on save.
            </div>
          )}
          {check === "bad" && (
            <div className="rounded-lg bg-red-500/10 p-3 text-sm text-red-300">
              Not a valid campaign ID, or it is not in the connected ad account.
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={check !== "ok"}>Add campaign</Button>
          </div>
        </form>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
