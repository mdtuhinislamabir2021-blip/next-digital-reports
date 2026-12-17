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
        title="ক্যাম্পেইন"
        subtitle="যে ক্যাম্পেইনগুলো ক্লায়েন্টদের দেখানো হয়। নাম আর ফলাফল প্রতি ঘণ্টায় Meta থেকে আপডেট হয়।"
        action={<Button onClick={() => setOpen(true)} disabled={!canAdd}><Plus className="h-4 w-4" /> নতুন ক্যাম্পেইন</Button>}
      />

      {!canAdd && (
        <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm text-amber-200">
          আগে Meta সংযোগ পেজে Facebook সংযোগ করুন, তাহলে আপনার অ্যাড অ্যাকাউন্টগুলো এখানে দেখা যাবে।
        </div>
      )}

      <Card>
        {campaigns.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">এখনো কোনো ক্যাম্পেইন নেই। Meta থেকে বেছে নিতে “নতুন ক্যাম্পেইন” চাপুন।</p>
        ) : (
          <Table head={["ক্যাম্পেইন", "ক্যাম্পেইন আইডি", "অ্যাড অ্যাকাউন্ট", "ক্লায়েন্ট", "অবস্থা", "শেষ আপডেট", ""]}>
            {campaigns.map((c) => (
              <tr key={c.id}>
                <td className="font-medium text-white">{c.name || <span className="text-zinc-500">নাম Meta থেকে আসবে</span>}</td>
                <td className="font-mono text-xs text-zinc-300">{c.metaCampaignId}</td>
                <td className="text-xs text-zinc-400">{c.adAccountLabel}</td>
                <td className="text-zinc-300">{c.clientName}</td>
                <td>{c.effectiveStatus === "UNKNOWN" ? <span className="text-xs text-zinc-500">এখনো সিঙ্ক হয়নি</span> : <StatusBadge status={c.effectiveStatus} />}</td>
                <td className="text-zinc-400">
                  {c.lastSyncedAt ? fmt.dateTime(c.lastSyncedAt) : "কখনো না"}
                  {c.lastSyncError && <span className="mt-1 block max-w-xs text-xs text-red-400" title={c.lastSyncError}>{friendlySyncError(c.lastSyncError)}</span>}
                </td>
                <td>
                  <Button variant="ghost" className="h-9 px-2.5" onClick={() => { setEditing(c); setOpen(true); }} aria-label="ক্যাম্পেইন এডিট করুন">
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
          <h2 className="text-lg font-bold text-white">অ্যাড অ্যাকাউন্ট</h2>
          <p className="text-sm text-zinc-400">যে Meta অ্যাড অ্যাকাউন্টে আপনার ক্যাম্পেইনগুলো চলে।</p>
        </div>
        <Button variant="secondary" onClick={() => setAccOpen(true)}><Plus className="h-4 w-4" /> নতুন অ্যাড অ্যাকাউন্ট</Button>
      </div>
      <Card>
        {adAccounts.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-500">এখনো কোনো অ্যাড অ্যাকাউন্ট নেই।</p>
        ) : (
          <Table head={["নাম", "অ্যাড অ্যাকাউন্ট আইডি", "অবস্থা", "মুদ্রা", "ক্যাম্পেইন"]}>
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

      <Modal open={open} onClose={close} title={editing ? "ক্যাম্পেইন এডিট করুন" : "নতুন ক্যাম্পেইন যোগ করুন"}>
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
              show(added ? "ক্যাম্পেইন যোগ হয়েছে। Facebook থেকে ফলাফল আনা হচ্ছে…" : "ক্যাম্পেইন আপডেট হয়েছে");
              close();
              // Pull the new campaign's results now instead of waiting for the hourly sync.
              if (added) {
                void syncMetaNow()
                  .then((r) => show(r.ok ? "Facebook থেকে ফলাফল চলে এসেছে" : r.error))
                  .catch(() => show("পরের ঘণ্টার সিঙ্কে ফলাফল চলে আসবে।"));
              }
            });
          }}
        >
          {editing ? (
            <>
              <Field label="ক্লায়েন্ট" hint="যে ক্লায়েন্ট এই ক্যাম্পেইনের রিপোর্ট দেখবেন।">
                <select name="client" className={inputCls} required defaultValue={editing.clientId}>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status === "paused" ? " (বিরতিতে)" : ""}</option>)}
                </select>
              </Field>
              <Field label="অ্যাড অ্যাকাউন্ট">
                <select name="adAccount" className={inputCls} required defaultValue={editing.adAccountId}>
                  {adAccounts.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}</option>)}
                </select>
              </Field>
              <Field label="ক্যাম্পেইন আইডি" hint="ক্যাম্পেইন আইডি বদলানো যায় না। দরকার হলে নতুন ক্যাম্পেইন যোগ করুন।">
                <input name="metaId" className={inputCls + " font-mono"} disabled defaultValue={editing.metaCampaignId} />
              </Field>
              <Field label="ক্যাম্পেইনের নাম (ঐচ্ছিক)" hint="সিঙ্কের সময় Meta থেকে আসল নাম বসে যাবে।">
                <input name="name" className={inputCls} maxLength={200} defaultValue={editing.name} />
              </Field>
            </>
          ) : (
            <CampaignPicker adAccounts={adAccounts} clients={clients} existing={campaigns.map((c) => c.metaCampaignId)} />
          )}
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          {editing && confirmDelete && (
            <div role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
              <b>{editing.name || editing.metaCampaignId}</b> এই সাইট থেকে সরাবেন? এর সেভ করা ফলাফল আর সব রিপোর্ট
              লিংক মুছে যাবে, ক্লায়েন্ট আর খুলতে পারবেন না। Meta-তে ক্যাম্পেইনটির কিছুই হবে না।
              <div className="mt-3 flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setConfirmDelete(false)}>না, রাখুন</Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={pending}
                  onClick={() => start(async () => {
                    const res = await deleteCampaign(editing.id);
                    if (!res.ok) return setError(res.error);
                    show("ক্যাম্পেইন সরানো হয়েছে");
                    close();
                  })}
                >
                  {pending ? "সরানো হচ্ছে…" : "হ্যাঁ, সরান"}
                </Button>
              </div>
            </div>
          )}
          <div className="sticky -bottom-6 z-10 -mx-6 -mb-6 flex items-center justify-between gap-2 border-t border-white/[.07] bg-ink-800 px-6 py-4">
            {editing && !confirmDelete ? (
              <Button type="button" variant="danger" onClick={() => setConfirmDelete(true)}><Trash2 className="h-4 w-4" /> সরান</Button>
            ) : <span />}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={close}>বাতিল</Button>
              <Button type="submit" disabled={pending || confirmDelete}>{pending ? "সেভ হচ্ছে…" : editing ? "সেভ করুন" : "ক্যাম্পেইন যোগ করুন"}</Button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={accOpen} onClose={closeAcc} title="নতুন Meta অ্যাড অ্যাকাউন্ট">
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
              show("অ্যাড অ্যাকাউন্ট যোগ হয়েছে");
              closeAcc();
            });
          }}
        >
          <Field label="অ্যাড অ্যাকাউন্ট আইডি" hint="Ads Manager → উপরে বামে অ্যাকাউন্ট মেনু, অথবা Business Settings → Ad accounts। শুধু সংখ্যা দিলেও চলবে।">
            <input name="accountId" className={inputCls + " font-mono"} placeholder="act_1234567890" required maxLength={40} />
          </Field>
          <Field label="নাম (ঐচ্ছিক)"><input name="name" className={inputCls} maxLength={120} placeholder="Next Digital — Main" /></Field>
          <Field label="মুদ্রা" hint="রিপোর্টে USD দেখানো হয়, তাই USD অ্যাড অ্যাকাউন্ট ভালো।">
            <input name="currency" className={inputCls} defaultValue="USD" maxLength={3} required />
          </Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={closeAcc}>বাতিল</Button>
            <Button type="submit" disabled={pending}>{pending ? "সেভ হচ্ছে…" : "অ্যাড অ্যাকাউন্ট যোগ করুন"}</Button>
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
    return "Meta এই ক্যাম্পেইন আইডি খুঁজে পাচ্ছে না। আইডিটি দেখুন, অথবা সরিয়ে তালিকা থেকে বেছে নিন।";
  if (/access token|session has expired|OAuthException/i.test(msg))
    return "Meta সংযোগ নতুন করতে হবে। Meta সংযোগ পেজে গিয়ে আবার সংযোগ করুন চাপুন।";
  if (/rate limit|too many calls|request limit/i.test(msg)) return "Meta এখন ব্যস্ত। পরের ঘণ্টায় আবার চেষ্টা করবে।";
  return msg.length > 140 ? msg.slice(0, 140) + "…" : msg;
}

const accountLabel = (a: AdAccountRow) => (a.name ? `${a.name} (${a.metaAdAccountId})` : a.metaAdAccountId);

const STATUS_LABEL: Record<string, string> = {
  ACTIVE: "চালু", IN_REVIEW: "রিভিউ চলছে", PROCESSING: "প্রস্তুত হচ্ছে", ERROR: "সমস্যা", REJECTED: "বাতিল (Meta)", COMPLETED: "শেষ হয়েছে",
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
  { key: "running", label: "চলমান", match: ["ACTIVE", "IN_REVIEW", "PROCESSING"] },
  { key: "ACTIVE", label: "চালু", match: ["ACTIVE"] },
  { key: "IN_REVIEW", label: "রিভিউ চলছে", match: ["IN_REVIEW"] },
  { key: "PROCESSING", label: "প্রস্তুত হচ্ছে", match: ["PROCESSING"] },
  { key: "problem", label: "বাতিল / সমস্যা", match: ["REJECTED", "ERROR"] },
  { key: "COMPLETED", label: "শেষ হয়েছে", match: ["COMPLETED"] },
  { key: "all", label: "সব", match: [] },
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
      <Field label="অ্যাড অ্যাকাউন্ট">
        <select name="adAccount" className={inputCls} required value={account} onChange={(e) => { setAccount(e.target.value); pick(""); }}>
          {sorted.map((a) => <option key={a.id} value={a.id}>{accountLabel(a)}{a.status === "active" ? "" : " — Meta-তে বন্ধ"}</option>)}
        </select>
      </Field>
      {manual ? (
        <>
          <Field label="ক্যাম্পেইন আইডি" hint="Ads Manager → Campaigns ট্যাব → ID কলাম। আইডি সাধারণত 120 দিয়ে শুরু হয়, ১৭–১৮ সংখ্যার।">
            <input name="metaId" className={inputCls + " font-mono"} inputMode="numeric" placeholder="120210000000000000" required maxLength={40} />
          </Field>
          <Field label="ক্যাম্পেইনের নাম (ঐচ্ছিক)" hint="সিঙ্কের সময় Meta থেকে আসল নাম বসে যাবে।">
            <input name="name" className={inputCls} maxLength={200} />
          </Field>
        </>
      ) : (
        <div>
          <div className="mb-1.5 text-sm font-medium text-zinc-200">Ads Manager-এর ক্যাম্পেইন</div>
          {loading ? (
            <p className="rounded-lg border border-white/10 px-3 py-4 text-sm text-zinc-500">Meta থেকে ক্যাম্পেইন আনা হচ্ছে…</p>
          ) : current?.error ? (
            <p role="alert" className="rounded-lg border border-red-500/20 px-3 py-4 text-sm text-red-400">{current.error}</p>
          ) : (
            <>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="ক্যাম্পেইন বা পেজের নাম দিয়ে খুঁজুন"
                aria-label="ক্যাম্পেইন খুঁজুন"
                className={inputCls + " mb-2"}
              />
              <div role="tablist" aria-label="ক্যাম্পেইনের অবস্থা" className="mb-2 flex flex-wrap gap-1.5">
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
                  {q ? "এই নামে কোনো ক্যাম্পেইন পাওয়া যায়নি।" : "এই অ্যাড অ্যাকাউন্টে এই অবস্থার কোনো ক্যাম্পেইন নেই।"}
                </p>
              ) : (
                <div role="radiogroup" aria-label="ক্যাম্পেইন" className="max-h-64 space-y-1.5 overflow-y-auto pr-1">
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
                          <span className="block truncate text-sm font-medium text-white">{c.name || "(নাম নেই)"}</span>
                          <span className="block truncate text-xs text-zinc-400">
                            {pageLabel(c) ? <>পেজ: {pageLabel(c)} · </> : null}
                            <span className="font-mono text-zinc-500">{c.id}</span>
                            {c.status === "COMPLETED" && c.endsAt ? <> · শেষ {fmt.date(c.endsAt)}</> : null}
                            {added ? " · আগেই যোগ করা" : ""}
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
        {manual ? "Ads Manager-এর তালিকা থেকে বেছে নিন" : "নিজে ক্যাম্পেইন আইডি লিখুন"}
      </button>

      <Field
        label="ক্লায়েন্ট"
        hint={linked && client === linked.id
          ? "নিজে থেকেই বাছা হয়েছে: এই ক্লায়েন্ট ক্যাম্পেইনের Facebook পেজের সাথে যুক্ত।"
          : "যে ক্লায়েন্ট এই ক্যাম্পেইনের রিপোর্ট দেখবেন।"}
      >
        <select name="client" className={inputCls} required value={client} onChange={(e) => setClientChoice(e.target.value)}>
          {!manual && pickedItem && <option value="new">+ নতুন ক্লায়েন্ট: {newClientName || suggestedClient(pickedItem)}</option>}
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.status === "paused" ? " (বিরতিতে)" : ""}</option>)}
          {(manual || !pickedItem) && clients.length === 0 && <option value="">আগে ক্লায়েন্ট পেজে একজন ক্লায়েন্ট যোগ করুন</option>}
        </select>
      </Field>
      {client === "new" && !manual && pickedItem && (
        <Field label="নতুন ক্লায়েন্টের নাম" hint={pickedItem.pageName ? "ক্যাম্পেইনের Facebook পেজ থেকে নেওয়া। চাইলে বদলাতে পারেন।" : "ক্যাম্পেইনের নাম থেকে নেওয়া। চাইলে বদলাতে পারেন।"}>
          <input name="newClientName" className={inputCls} required maxLength={120} value={newClientName} onChange={(e) => setNewName(e.target.value)} />
        </Field>
      )}
    </>
  );
}
