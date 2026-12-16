"use client";

import { Pencil, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import { addAdAccount, saveCampaign } from "@/lib/actions/admin";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import type { AdAccountRow, CampaignRow, ClientRow } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";

export function LiveCampaignsScreen({
  campaigns, clients, adAccounts, adminEmail,
}: { campaigns: CampaignRow[]; clients: ClientRow[]; adAccounts: AdAccountRow[]; adminEmail: string }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<CampaignRow | null>(null);
  const [accOpen, setAccOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { toast, show } = useToast();
  const close = () => { setOpen(false); setEditing(null); setError(null); };
  const closeAcc = () => { setAccOpen(false); setError(null); };
  const canAdd = clients.length > 0 && adAccounts.length > 0;

  return (
    <AdminShell active="campaigns" adminEmail={adminEmail}>
      <PageHeader
        title="Campaigns"
        subtitle="Facebook campaign IDs assigned to clients. Names and results come from Meta every hour."
        action={<Button onClick={() => setOpen(true)} disabled={!canAdd}><Plus className="h-4 w-4" /> Add campaign ID</Button>}
      />

      {!canAdd && (
        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
          {clients.length === 0 ? "Add a client first (Clients page). " : ""}
          {adAccounts.length === 0 ? "Add the ad account that runs the campaigns (below)." : ""}
        </div>
      )}

      <Card>
        {campaigns.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">No campaigns yet.</p>
        ) : (
          <Table head={["Campaign", "Meta campaign ID", "Ad account", "Client", "Status", "Last synced", ""]}>
            {campaigns.map((c) => (
              <tr key={c.id}>
                <td className="font-medium text-white">{c.name || <span className="text-zinc-500">Name comes from Meta sync</span>}</td>
                <td className="font-mono text-xs text-zinc-300">{c.metaCampaignId}</td>
                <td className="text-xs text-zinc-400">{c.adAccountLabel}</td>
                <td className="text-zinc-300">{c.clientName}</td>
                <td>{c.effectiveStatus === "UNKNOWN" ? <span className="text-xs text-zinc-500">Not synced</span> : <StatusBadge status={c.effectiveStatus} />}</td>
                <td className="text-zinc-400">
                  {c.lastSyncedAt ? fmt.dateTime(c.lastSyncedAt) : "Never"}
                  {c.lastSyncError && <span className="mt-1 block max-w-xs text-xs text-red-400" title={c.lastSyncError}>{c.lastSyncError}</span>}
                </td>
                <td>
                  <Button variant="ghost" className="h-9 px-2.5" onClick={() => { setEditing(c); setOpen(true); }} aria-label="Edit campaign">
                    <Pencil className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <div className="mt-8 mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">Ad accounts</h2>
          <p className="text-sm text-zinc-400">The Meta ad accounts your campaigns run in.</p>
        </div>
        <Button variant="secondary" onClick={() => setAccOpen(true)}><Plus className="h-4 w-4" /> Add ad account</Button>
      </div>
      <Card>
        {adAccounts.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">No ad accounts yet.</p>
        ) : (
          <Table head={["Name", "Ad account ID", "Currency", "Campaigns"]}>
            {adAccounts.map((a) => (
              <tr key={a.id}>
                <td className="text-white">{a.name || "—"}</td>
                <td className="font-mono text-xs text-zinc-300">{a.metaAdAccountId}</td>
                <td className="text-zinc-400">{a.currency}</td>
                <td className="text-zinc-300">{a.campaignCount}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={close} title={editing ? "Edit campaign" : "Add Facebook campaign ID"}>
        <form
          key={editing?.id ?? "new"}
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const res = await saveCampaign({
                id: editing?.id,
                clientId: String(f.get("client") ?? ""),
                adAccountId: String(f.get("adAccount") ?? ""),
                metaCampaignId: editing ? editing.metaCampaignId : String(f.get("metaId") ?? ""),
                name: String(f.get("name") ?? ""),
              });
              if (!res.ok) return setError(res.error);
              show(editing ? "Campaign updated" : "Campaign added");
              close();
            });
          }}
        >
          <Field label="Client" hint="The client who will see this campaign's report.">
            <select name="client" className={inputCls} required defaultValue={editing?.clientId}>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status === "paused" ? " (paused)" : ""}</option>)}
            </select>
          </Field>
          <Field label="Ad account">
            <select name="adAccount" className={inputCls} required defaultValue={editing?.adAccountId}>
              {adAccounts.map((a) => <option key={a.id} value={a.id}>{a.name ? `${a.name} (${a.metaAdAccountId})` : a.metaAdAccountId}</option>)}
            </select>
          </Field>
          <Field label="Meta campaign ID" hint={editing ? "A campaign ID can't be changed. Add a new campaign instead." : "Ads Manager → Campaigns tab → ID column (turn it on under Columns if hidden)."}>
            <input name="metaId" className={inputCls + " font-mono"} inputMode="numeric" placeholder="120210000000000" required={!editing} disabled={!!editing} defaultValue={editing?.metaCampaignId} maxLength={40} />
          </Field>
          <Field label="Campaign name (optional)" hint="Meta sync will replace it with the real name.">
            <input name="name" className={inputCls} maxLength={200} defaultValue={editing?.name} />
          </Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : editing ? "Save changes" : "Add campaign"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={accOpen} onClose={closeAcc} title="Add Meta ad account">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            start(async () => {
              const res = await addAdAccount({
                metaAdAccountId: String(f.get("accountId") ?? ""),
                name: String(f.get("name") ?? ""),
                currency: String(f.get("currency") ?? "USD"),
              });
              if (!res.ok) return setError(res.error);
              show("Ad account added");
              closeAcc();
            });
          }}
        >
          <Field label="Ad account ID" hint="Ads Manager → top-left account menu, or Business Settings → Ad accounts. Numbers only is fine.">
            <input name="accountId" className={inputCls + " font-mono"} placeholder="act_1234567890" required maxLength={40} />
          </Field>
          <Field label="Name (optional)"><input name="name" className={inputCls} maxLength={120} placeholder="Next Digital — Main" /></Field>
          <Field label="Currency" hint="Reports show USD, so USD ad accounts are recommended.">
            <input name="currency" className={inputCls} defaultValue="USD" maxLength={3} required />
          </Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={closeAcc}>Cancel</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Add ad account"}</Button>
          </div>
        </form>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
