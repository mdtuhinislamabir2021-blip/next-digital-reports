"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { addAdAccount, deleteCampaign, saveCampaign } from "@/lib/actions/admin";
import { listMetaCampaigns, syncMetaNow, type MetaCampaignOption } from "@/lib/actions/meta";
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
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, start] = useTransition();
  const { toast, show } = useToast();
  const close = () => { setOpen(false); setEditing(null); setError(null); setConfirmDelete(false); };
  const canAddNow = adAccounts.length > 0;
  // "/admin/campaigns#add" (from the report link dialog) opens Add campaign straight away.
  useEffect(() => {
    if (window.location.hash !== "#add") return;
    history.replaceState(null, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time open from a link
    if (canAddNow) setOpen(true);
  }, [canAddNow]);
  const sortedAccounts = [...adAccounts].sort(
    (a, b) => Number(b.status === "active") - Number(a.status === "active") || b.campaignCount - a.campaignCount,
  );
  const closeAcc = () => { setAccOpen(false); setError(null); };
  const canAdd = adAccounts.length > 0;

  return (
    <AdminShell active="campaigns" adminEmail={adminEmail}>
      <PageHeader
        title="Campaigns"
        subtitle="Campaigns you show to clients. Names and results update from Meta every hour."
        action={<Button onClick={() => setOpen(true)} disabled={!canAdd}><Plus className="h-4 w-4" /> Add campaign</Button>}
      />

      {!canAdd && (
        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
          Connect Facebook on the Meta connection page first, so your ad accounts appear here.
        </div>
      )}

      <Card>
        {campaigns.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">No campaigns yet. Click “Add campaign” to pick one from Meta.</p>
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
                  {c.lastSyncError && <span className="mt-1 block max-w-xs text-xs text-red-400" title={c.lastSyncError}>{friendlySyncError(c.lastSyncError)}</span>}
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
          <Table head={["Name", "Ad account ID", "Status", "Currency", "Campaigns"]}>
            {sortedAccounts.map((a) => (
              <tr key={a.id}>
                <td className="text-white">{a.name || "—"}</td>
                <td className="font-mono text-xs text-zinc-300">{a.metaAdAccountId}</td>
                <td><StatusBadge status={a.status} /></td>
                <td className="text-zinc-400">{a.currency}</td>
                <td className="text-zinc-300">{a.campaignCount}</td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={close} title={editing ? "Edit campaign" : "Add campaign"}>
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
                newClientName: String(f.get("newClientName") ?? ""),
                pageId: String(f.get("pageId") ?? ""),
                adAccountId: String(f.get("adAccount") ?? ""),
                metaCampaignId: editing ? editing.metaCampaignId : String(f.get("metaId") ?? ""),
                name: String(f.get("name") ?? ""),
              });
              if (!res.ok) return setError(res.error);
              const added = !editing;
              show(added ? "Campaign added. Loading its results from Facebook…" : "Campaign updated");
              close();
              // Pull the new campaign's results now instead of waiting for the hourly sync.
              if (added) {
                void syncMetaNow()
                  .then((r) => show(r.ok ? "Results loaded from Facebook" : r.error))
                  .catch(() => show("Results will load with the next hourly sync."));
              }
            });
          }}
        >
          {editing ? (
            <>
              <Field label="Client" hint="The client who will see this campaign's report.">
                <select name="client" className={inputCls} required defaultValue={editing.clientId}>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status === "paused" ? " (paused)" : ""}</option>)}
                </select>
              </Field>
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
            <CampaignPicker adAccounts={adAccounts} clients={clients} existing={campaigns.map((c) => c.metaCampaignId)} />
          )}
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          {editing && confirmDelete && (
            <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
              Remove <b>{editing.name || editing.metaCampaignId}</b> from this site? Its saved results and all its report
              links will be deleted, so the client can no longer open them. The campaign in Meta is not touched.
              <div className="mt-3 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>Keep it</Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={pending}
                  onClick={() => start(async () => {
                    const res = await deleteCampaign(editing.id);
                    if (!res.ok) return setError(res.error);
                    show("Campaign removed");
                    close();
                  })}
                >
                  {pending ? "Removing…" : "Yes, remove"}
                </Button>
              </div>
            </div>
          )}
          <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 flex items-center justify-between gap-2 border-t border-white/[.07] bg-ink-800 px-6 py-4">
            {editing && !confirmDelete ? (
              <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> Remove</Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
              <Button type="submit" disabled={pending || confirmDelete}>{pending ? "Saving…" : editing ? "Save changes" : "Add campaign"}</Button>
            </div>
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

/** Meta's error text is long and technical; show a short hint instead (full text stays in the tooltip). */
function friendlySyncError(msg: string): string {
  if (/does not exist|missing permissions|Unsupported get request/i.test(msg))
    return "Meta can't find this campaign ID. Check the ID, or remove it and pick the campaign from the list.";
  if (/access token|session has expired|OAuthException/i.test(msg))
    return "The Meta connection needs to be renewed. Open the Meta page and click Connect again.";
  if (/rate limit|too many calls|request limit/i.test(msg)) return "Meta is busy right now. It will try again next hour.";
  return msg.length > 140 ? msg.slice(0, 140) + "…" : msg;
}

const accountLabel = (a: AdAccountRow) => (a.name ? `${a.name} (${a.metaAdAccountId})` : a.metaAdAccountId);

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "Active", IN_REVIEW: "In review", PROCESSING: "Processing", ERROR: "Error", REJECTED: "Rejected", COMPLETED: "Completed",
};
const STATUS_CLS: Record<string, string> = {
  ACTIVE: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/20",
  IN_REVIEW: "bg-sky-500/10 text-sky-300 ring-sky-500/20",
  PROCESSING: "bg-violet-500/10 text-violet-300 ring-violet-500/20",
  ERROR: "bg-amber-500/10 text-amber-300 ring-amber-500/20",
  REJECTED: "bg-red-500/10 text-red-400 ring-red-500/20",
  COMPLETED: "bg-zinc-500/10 text-zinc-300 ring-zinc-500/20",
};
const FILTERS: { key: string; label: string; match: string[] }[] = [
  { key: "running", label: "Running", match: ["ACTIVE", "IN_REVIEW", "PROCESSING"] },
  { key: "ACTIVE", label: "Active", match: ["ACTIVE"] },
  { key: "IN_REVIEW", label: "In review", match: ["IN_REVIEW"] },
  { key: "PROCESSING", label: "Processing", match: ["PROCESSING"] },
  { key: "problem", label: "Rejected / Error", match: ["REJECTED", "ERROR"] },
  { key: "COMPLETED", label: "Completed", match: ["COMPLETED"] },
  { key: "all", label: "All", match: [] },
];

const pageLabel = (c: MetaCampaignOption) => c.pageName ?? null;
/** Suggested name for a new client: the Page name, else the campaign name. */
const suggestedClient = (c: MetaCampaignOption) => (pageLabel(c) ?? c.name).slice(0, 120);

/**
 * New campaign: pick the ad account and its campaigns load from Meta, with
 * the status Ads Manager shows. Click one; the client is picked from the
 * campaign's Facebook Page (or a new client is made for that Page).
 */
function CampaignPicker({ adAccounts, clients, existing }: { adAccounts: AdAccountRow[]; clients: ClientRow[]; existing: string[] }) {
  const sorted = [...adAccounts].sort((a, b) => Number(b.status === "active") - Number(a.status === "active"));
  const [account, setAccount] = useState(sorted[0]?.id ?? "");
  const [list, setList] = useState<{ account: string; items: MetaCampaignOption[] | null; error: string | null } | null>(null);
  const [manual, setManual] = useState(false);
  const [picked, setPicked] = useState("");
  const [filter, setFilter] = useState("running");
  const [query, setQuery] = useState("");
  const [clientChoice, setClientChoice] = useState<string | null>(null);
  const [newName, setNewName] = useState<string | null>(null);
  const existingRef = useRef(existing);
  useEffect(() => { existingRef.current = existing; }, [existing]);

  // Load the list once per ad account (switching to manual entry and back keeps it).
  useEffect(() => {
    if (!account) return;
    let alive = true;
    listMetaCampaigns(account).then((r) => {
      if (!alive) return;
      setList({ account, items: r.ok ? r.campaigns : null, error: r.ok ? null : r.error });
      const free = r.ok ? r.campaigns.filter((c) => !existingRef.current.includes(c.id)) : [];
      setPicked((free.find((c) => FILTERS[0].match.includes(c.status)) ?? free[0])?.id ?? "");
    });
    return () => { alive = false; };
  }, [account]);

  const current = list?.account === account ? list : null;
  const loading = !current;
  const items = current?.items ?? null;
  const pickedItem = items?.find((c) => c.id === picked) ?? null;

  const counts = new Map(FILTERS.map((f) => [f.key, (items ?? []).filter((c) => !f.match.length || f.match.includes(c.status)).length]));
  const active = FILTERS.find((f) => f.key === filter) ?? FILTERS[0];
  const q = query.trim().toLowerCase();
  const shown = (items ?? []).filter((c) =>
    (!active.match.length || active.match.includes(c.status)) &&
    (!q || c.name.toLowerCase().includes(q) || (c.pageName ?? "").toLowerCase().includes(q) || c.id.includes(q)));

  // Client: the one linked to this campaign's Page, else a new client for it.
  const linked = pickedItem?.pageId ? clients.find((c) => c.metaPageId === pickedItem.pageId) ?? null : null;
  const autoClient = manual ? (clients[0]?.id ?? "new") : linked ? linked.id : "new";
  const client = clientChoice ?? autoClient;
  const newClientName = newName ?? (pickedItem ? suggestedClient(pickedItem) : "");
  const pick = (id: string) => { setPicked(id); setClientChoice(null); setNewName(null); };

  return (
    <>
      <Field label="Ad account">
        <select name="adAccount" className={inputCls} required value={account} onChange={(e) => { setAccount(e.target.value); pick(""); }}>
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
          <div className="mb-1.5 text-sm font-medium text-zinc-200">Campaigns in Ads Manager</div>
          {loading ? (
            <p className="rounded-lg border border-white/10 px-3 py-4 text-sm text-zinc-500">Loading campaigns from Meta…</p>
          ) : current?.error ? (
            <p role="alert" className="rounded-lg border border-red-500/20 px-3 py-4 text-sm text-red-400">{current.error}</p>
          ) : (
            <>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by campaign or Page name"
                aria-label="Search campaigns"
                className={inputCls + " mb-2"}
              />
              <div role="tablist" aria-label="Campaign status" className="mb-2 flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    role="tab"
                    aria-selected={filter === f.key}
                    onClick={() => setFilter(f.key)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset transition",
                      filter === f.key ? "bg-brand text-white ring-brand" : "text-zinc-300 ring-white/10 hover:bg-white/5",
                    )}
                  >
                    {f.label} <span className="opacity-70">{counts.get(f.key) ?? 0}</span>
                  </button>
                ))}
              </div>
              {shown.length === 0 ? (
                <p className="rounded-lg border border-white/10 px-3 py-4 text-sm text-zinc-400">
                  {q ? "No campaign matches your search." : "No campaigns with this status in this ad account."}
                </p>
              ) : (
                <div role="radiogroup" aria-label="Campaigns" className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
                  {shown.map((c) => {
                    const added = existing.includes(c.id);
                    const on = picked === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        disabled={added}
                        onClick={() => pick(c.id)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition",
                          on ? "border-brand bg-brand/10" : "border-white/10 hover:border-white/25 hover:bg-white/[.03]",
                          added && "cursor-not-allowed opacity-50 hover:border-white/10 hover:bg-transparent",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium text-white">{c.name || "(no name)"}</span>
                          <span className="block truncate text-xs text-zinc-400">
                            {pageLabel(c) ? <>Page: {pageLabel(c)} · </> : null}
                            <span className="font-mono text-zinc-500">{c.id}</span>
                            {c.status === "COMPLETED" && c.endsAt ? <> · ended {fmt.date(c.endsAt)}</> : null}
                            {added ? " · already added" : ""}
                          </span>
                        </span>
                        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", STATUS_CLS[c.status] ?? STATUS_CLS.COMPLETED)}>
                          {STATUS_LABEL[c.status] ?? c.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
          <input type="hidden" name="metaId" value={picked} />
          <input type="hidden" name="name" value={pickedItem?.name ?? ""} />
          <input type="hidden" name="pageId" value={pickedItem?.pageId ?? ""} />
        </div>
      )}
      <button type="button" className="text-xs font-medium text-zinc-400 underline hover:text-white" onClick={() => { setManual((m) => !m); setClientChoice(null); }}>
        {manual ? "Pick from the Ads Manager list instead" : "Type a campaign ID by hand instead"}
      </button>

      <Field
        label="Client"
        hint={linked && client === linked.id
          ? "Picked by itself: this client is linked to the campaign's Facebook Page."
          : "The client who will see this campaign's report."}
      >
        <select name="client" className={inputCls} required value={client} onChange={(e) => setClientChoice(e.target.value)}>
          {!manual && pickedItem && <option value="new">+ New client: {newClientName || suggestedClient(pickedItem)}</option>}
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status === "paused" ? " (paused)" : ""}</option>)}
          {(manual || !pickedItem) && clients.length === 0 && <option value="">Add a client on the Clients page first</option>}
        </select>
      </Field>
      {client === "new" && !manual && pickedItem && (
        <Field label="New client name" hint={pickedItem.pageName ? "From the campaign's Facebook Page. You can change it." : "From the campaign name. You can change it."}>
          <input name="newClientName" className={inputCls} required maxLength={120} value={newClientName} onChange={(e) => setNewName(e.target.value)} />
        </Field>
      )}
    </>
  );
}
