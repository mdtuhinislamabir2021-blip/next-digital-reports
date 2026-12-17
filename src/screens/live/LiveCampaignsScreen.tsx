"use client";

import { Pencil, Plus } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { addAdAccount, saveCampaign } from "@/lib/actions/admin";
import { listMetaCampaigns, type MetaCampaignOption } from "@/lib/actions/meta";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, cn, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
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
          {editing ? (
            <>
              <Field label="Ad account">
                <select name="adAccount" className={inputCls} required defaultValue={editing.adAccountId}>
                  {adAccounts.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
                </select>
              </Field>
              <Field label="Meta campaign ID" hint="A campaign ID can't be changed. Add a new campaign instead.">
                <input name="metaId" className={inputCls + " font-mono"} disabled defaultValue={editing.metaCampaignId} />
              </Field>
              <Field label="Campaign name (optional)" hint="Meta sync will replace it with the real name.">
                <input name="name" className={inputCls} maxLength={200} defaultValue={editing.name} />
              </Field>
            </>
          ) : (
            <CampaignPicker adAccounts={adAccounts} existing={campaigns.map((c) => c.metaCampaignId)} />
          )}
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

const accountLabel = (a: AdAccountRow) => (a.name ? `${a.name} (${a.metaAdAccountId})` : a.metaAdAccountId);

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Active", PENDING_REVIEW: "In review", IN_PROCESS: "Processing", PREAPPROVED: "Processing", WITH_ISSUES: "With issues",
};
const STATUS_CLS: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  PENDING_REVIEW: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  IN_PROCESS: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  PREAPPROVED: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  WITH_ISSUES: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
};

/**
 * New campaign: pick the ad account, and its running campaigns (active, in
 * review, processing) load from Meta. Click one to choose it. Typing an ID by
 * hand stays possible.
 */
function CampaignPicker({ adAccounts, existing }: { adAccounts: AdAccountRow[]; existing: string[] }) {
  const sorted = [...adAccounts].sort((a, b) => Number(b.status === "active") - Number(a.status === "active"));
  const [account, setAccount] = useState(sorted[0]?.id ?? "");
  const [list, setList] = useState<{ account: string; items: MetaCampaignOption[] | null; error: string | null } | null>(null);
  const [manual, setManual] = useState(false);
  const [picked, setPicked] = useState("");
  const existingRef = useRef(existing);
  useEffect(() => { existingRef.current = existing; }, [existing]);

  // Load the list once per ad account (switching to manual entry and back keeps it).
  useEffect(() => {
    if (!account) return;
    let alive = true;
    listMetaCampaigns(account).then((r) => {
      if (!alive) return;
      setList({ account, items: r.ok ? r.campaigns : null, error: r.ok ? null : r.error });
      setPicked(r.ok ? (r.campaigns.find((c) => !existingRef.current.includes(c.id))?.id ?? "") : "");
    });
    return () => { alive = false; };
  }, [account]);

  const current = list?.account === account ? list : null;
  const loading = !current;
  const items = current?.items ?? null;
  const pickedName = items?.find((c) => c.id === picked)?.name ?? "";

  return (
    <>
      <Field label="Ad account">
        <select name="adAccount" className={inputCls} required value={account} onChange={(e) => { setAccount(e.target.value); setPicked(""); }}>
          {sorted.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}{a.status === "active" ? "" : " — disabled in Meta"}</option>)}
        </select>
      </Field>
      {manual ? (
        <>
          <Field label="Meta campaign ID" hint="Ads Manager → Campaigns tab → ID column. Campaign IDs usually start with 120 and are 17–18 digits.">
            <input name="metaId" className={inputCls + " font-mono"} inputMode="numeric" placeholder="120210000000000000" required maxLength={40} />
          </Field>
          <Field label="Campaign name (optional)" hint="Meta sync will replace it with the real name.">
            <input name="name" className={inputCls} maxLength={200} />
          </Field>
        </>
      ) : (
        <div>
          <div className="mb-1.5 text-sm font-medium text-zinc-200">Running campaigns</div>
          {loading ? (
            <p className="rounded-lg border border-white/10 px-3 py-4 text-sm text-zinc-500">Loading campaigns from Meta…</p>
          ) : current?.error ? (
            <p role="alert" className="rounded-lg border border-red-500/20 px-3 py-4 text-sm text-red-400">{current.error}</p>
          ) : !items || items.length === 0 ? (
            <p className="rounded-lg border border-white/10 px-3 py-4 text-sm text-zinc-400">No active, in-review or processing campaigns in this ad account.</p>
          ) : (
            <div role="radiogroup" aria-label="Running campaigns" className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {items.map((c) => {
                const added = existing.includes(c.id);
                const on = picked === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={added}
                    onClick={() => setPicked(c.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition",
                      on ? "border-brand bg-brand/10" : "border-white/10 hover:border-white/25 hover:bg-white/[.03]",
                      added && "cursor-not-allowed opacity-50 hover:border-white/10 hover:bg-transparent",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-white">{c.name || "(no name)"}</span>
                      <span className="block font-mono text-xs text-zinc-500">{c.id}{added ? " · already added" : ""}</span>
                    </span>
                    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", STATUS_CLS[c.status] ?? STATUS_CLS.WITH_ISSUES)}>
                      {STATUS_LABEL[c.status] ?? c.status}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          <input type="hidden" name="metaId" value={picked} />
          <input type="hidden" name="name" value={pickedName} />
        </div>
      )}
      <button type="button" className="text-xs font-medium text-zinc-400 underline hover:text-white" onClick={() => setManual((m) => !m)}>
        {manual ? "Pick from the running campaigns instead" : "Type a campaign ID by hand instead"}
      </button>
    </>
  );
}
