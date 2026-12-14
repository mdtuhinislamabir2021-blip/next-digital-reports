"use client";

import { Copy, ExternalLink, KeyRound, Plus, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import { fmt } from "@/lib/metrics";
import { useNav } from "@/lib/nav/NavContext";
import { campaignById, clientById, mockCampaigns, mockReportLinks, mockShellAccount } from "@/lib/mock/data";
import { writeSession } from "@/lib/prototypeSession";
import type { ReportLink } from "@/lib/types";

const BASE = process.env.NEXT_PUBLIC_APP_URL ?? "https://reports.nextdigital.example";
const urlFor = (t: string) => `${BASE}/r/${t}`;

function randomToken() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return btoa(String.fromCharCode(...a)).replace(/[+/=]/g, (c) => ({ "+": "-", "/": "_", "=": "" })[c]!);
}

export function ReportLinksScreen() {
  const [links, setLinks] = useState<ReportLink[]>(mockReportLinks);
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<ReportLink | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState<ReportLink | null>(null);
  const { toast, show } = useToast();
  const { go } = useNav();

  const copy = async (t: string) => {
    try { await navigator.clipboard.writeText(urlFor(t)); show("Link copied"); }
    catch { show("Copy blocked here. Select the link and copy it manually."); }
  };
  const openAsClient = (l: ReportLink) => { writeSession({ token: l.token }); go("client-access", l.token); };

  return (
    <AdminShell active="links" prototype account={mockShellAccount}>
      <PageHeader
        title="Report links"
        subtitle="Each link unlocks one campaign, and only after the client enters its campaign ID."
        action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Generate link</Button>}
      />

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-white/[.07] bg-ink-800 p-4 text-sm text-zinc-400">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p>
          Links use a random 192-bit token. Only its hash is stored, so a full link is shown once when you create it.
          Revoking a link blocks it immediately. Wrong campaign IDs are rate-limited.
        </p>
      </div>

      <Card>
        <Table head={["Label", "Campaign", "Views", "Expires", "Status", ""]}>
          {links.map((l) => {
            const c = campaignById(l.campaignId);
            return (
              <tr key={l.id}>
                <td>
                  <div className="font-medium text-white">{l.label}</div>
                  <div className="font-mono text-xs text-zinc-500">/r/{l.token.slice(0, 8)}…</div>
                </td>
                <td>
                  <div className="text-zinc-300">{c?.name}</div>
                  <div className="text-xs text-zinc-500">{c && clientById(c.clientId)?.name}</div>
                </td>
                <td className="text-zinc-300">
                  {l.viewCount}
                  {l.lastViewedAt && <div className="text-xs text-zinc-500">last {fmt.dateTime(l.lastViewedAt)}</div>}
                </td>
                <td className="text-zinc-400">{l.expiresAt ? fmt.date(l.expiresAt) : "Never"}</td>
                <td><StatusBadge status={l.revoked ? "revoked" : "active"} /></td>
                <td>
                  <div className="flex justify-end gap-1">
                    {!l.revoked && (
                      <>
                        <Button variant="ghost" className="h-9 px-2.5" onClick={() => copy(l.token)} aria-label="Copy link"><Copy className="h-4 w-4" /></Button>
                        <Button variant="ghost" className="h-9 px-2.5" onClick={() => openAsClient(l)} title="Open as client">
                          <ExternalLink className="h-4 w-4" /><span className="hidden xl:inline">Open as client</span>
                        </Button>
                        <Button variant="danger" className="h-9 px-3" onClick={() => setConfirmRevoke(l)}>Revoke</Button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </Table>
      </Card>

      <Modal open={open} onClose={() => setOpen(false)} title="Generate client report link">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const link: ReportLink = {
              id: `rl_${Date.now()}`,
              campaignId: String(f.get("campaign")),
              token: randomToken(),
              label: String(f.get("label")) || "Client report",
              createdAt: new Date().toISOString().slice(0, 10),
              expiresAt: (f.get("expires") as string) || null,
              revoked: false,
              viewCount: 0,
              lastViewedAt: null,
            };
            setLinks((ls) => [link, ...ls]);
            setOpen(false);
            setCreated(link);
          }}
        >
          <Field label="Campaign">
            <select name="campaign" className={inputCls}>
              {mockCampaigns.map((c) => (
                <option key={c.id} value={c.id}>{clientById(c.clientId)?.name} — {c.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Label" hint="For your reference, e.g. who receives it."><input name="label" className={inputCls} placeholder="Aurora — marketing manager" /></Field>
          <Field label="Expires (optional)"><input name="expires" type="date" className={inputCls} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit"><KeyRound className="h-4 w-4" /> Generate</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!created} onClose={() => setCreated(null)} title="Link created">
        {created && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">Copy it now. For security the full link is not shown again.</p>
            <div className="break-all rounded-lg border border-white/10 bg-ink-900 p-3 font-mono text-sm text-white">{urlFor(created.token)}</div>
            <p className="text-sm text-zinc-400">
              Send the client this link and their campaign ID{" "}
              <span className="font-mono text-white">{campaignById(created.campaignId)?.metaCampaignId}</span>.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => copy(created.token)}><Copy className="h-4 w-4" /> Copy link</Button>
              <Button onClick={() => setCreated(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!confirmRevoke} onClose={() => setConfirmRevoke(null)} title="Revoke this link?">
        <p className="text-sm text-zinc-400">
          “{confirmRevoke?.label}” will stop working immediately. Anyone who has it will see an access error.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmRevoke(null)}>Cancel</Button>
          <Button
            onClick={() => {
              setLinks((ls) => ls.map((x) => (x.id === confirmRevoke?.id ? { ...x, revoked: true } : x)));
              setConfirmRevoke(null);
              show("Link revoked (prototype only)");
            }}
          >
            Revoke link
          </Button>
        </div>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
