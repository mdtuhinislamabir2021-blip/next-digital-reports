"use client";

import { Copy, KeyRound, MessageCircle, Plus, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { generateReportLink, revokeLink } from "@/lib/actions/admin";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import type { CampaignRow, ReportLinkRow } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";

/** The message the client gets. The link sits on its own line so WhatsApp makes it clickable. */
function clientMessage(url: string, campaignId: string): string {
  return [
    "Hello! Here is your Facebook ad campaign report from Next Digital.",
    "",
    `Report link: ${url}`,
    `Campaign ID: ${campaignId}`,
    "",
    "Open the link and enter the Campaign ID. You will see your spend, messages, reach, engagement, start and end dates and budget.",
  ].join("\n");
}

function linkStatus(l: ReportLinkRow): string {
  if (l.revokedAt) return "revoked";
  if (l.expiresAt && new Date(l.expiresAt).getTime() <= Date.now()) return "expired";
  if (l.clientStatus !== "active") return "paused";
  return "active";
}

export function LiveReportLinksScreen({
  links, campaigns, adminEmail,
}: { links: ReportLinkRow[]; campaigns: CampaignRow[]; adminEmail: string }) {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<{ url: string; metaCampaignId: string } | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState<ReportLinkRow | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const { toast, show } = useToast();

  const copy = async (text: string) => {
    try { await navigator.clipboard.writeText(text); show("Copied"); }
    catch { show("Copy blocked. Select the link and copy it manually."); }
  };

  return (
    <AdminShell active="links" adminEmail={adminEmail}>
      <PageHeader
        title="Report links"
        subtitle="Each link unlocks one campaign, and only after the client enters its campaign ID."
        action={<Button onClick={() => setOpen(true)} disabled={campaigns.length === 0}><Plus className="h-4 w-4" /> Generate link</Button>}
      />

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-white/[.07] bg-ink-800 p-4 text-sm text-zinc-400">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p>
          Links use a random 256-bit token. Only its hash is stored, so the full link is shown once when you create it.
          Revoking blocks a link immediately and can&apos;t be undone. Pausing a client blocks all their links.
        </p>
      </div>

      <Card>
        {links.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">
            {campaigns.length === 0 ? "Add a campaign first, then generate its report link." : "No report links yet."}
          </p>
        ) : (
          <Table head={["Label", "Campaign", "Views", "Expires", "Status", ""]}>
            {[...links].sort((a, b) => Number(linkStatus(a) !== "active") - Number(linkStatus(b) !== "active")).map((l) => {
              const status = linkStatus(l);
              return (
                <tr key={l.id}>
                  <td>
                    <div className="font-medium text-white">{l.label}</div>
                    <div className="font-mono text-xs text-zinc-500">/r/{l.tokenHint}… · {fmt.date(l.createdAt)}</div>
                  </td>
                  <td>
                    <div className="text-zinc-300">{l.campaignName || <span className="font-mono text-xs">{l.metaCampaignId}</span>}</div>
                    <div className="text-xs text-zinc-500">{l.clientName} · <span className="font-mono">ID {l.metaCampaignId}</span></div>
                  </td>
                  <td className="text-zinc-300">
                    {l.viewCount}
                    {l.lastViewedAt && <div className="text-xs text-zinc-500">last {fmt.dateTime(l.lastViewedAt)}</div>}
                  </td>
                  <td className="text-zinc-400">{l.expiresAt ? fmt.date(l.expiresAt) : "Never"}</td>
                  <td><StatusBadge status={status} /></td>
                  <td>
                    {!l.revokedAt && (
                      <div className="flex justify-end">
                        <Button variant="danger" className="h-9 px-3" onClick={() => { setError(null); setConfirmRevoke(l); }}>Revoke</Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => { setOpen(false); setError(null); }} title="Generate client report link">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const day = String(f.get("expires") ?? "");
            // End of the chosen day in the admin's own time zone.
            const expiresAt = day ? new Date(`${day}T23:59:59`).toISOString() : null;
            start(async () => {
              const res = await generateReportLink({ campaignId: String(f.get("campaign") ?? ""), label: String(f.get("label") ?? ""), expiresAt });
              if (!res.ok || !res.data) return setError(res.ok ? "Could not create the link." : res.error);
              setOpen(false);
              setError(null);
              setCreated(res.data);
            });
          }}
        >
          <Field
            label="Campaign"
            hint={campaigns.length <= 1
              ? "Only campaigns you have added show here. Add more with the button below."
              : `${campaigns.length} campaigns. Only campaigns you have added show here.`}
          >
            <select name="campaign" className={inputCls} required defaultValue="">
              <option value="" disabled>Choose a client and campaign…</option>
              {Array.from(new Set(campaigns.map((c) => c.clientName))).sort((a, b) => a.localeCompare(b)).map((client) => (
                <optgroup key={client} label={client}>
                  {campaigns.filter((c) => c.clientName === client).map((c) => (
                    <option key={c.id} value={c.id}>{c.name || c.metaCampaignId} · ID {c.metaCampaignId}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <a
            href="/admin/campaigns#add"
            className="flex items-center gap-2 rounded-lg border border-dashed border-brand/40 bg-brand/[.06] px-3 py-2.5 text-sm font-semibold text-white hover:bg-brand/10"
          >
            <Plus className="h-4 w-4 text-brand" /> Add another client or campaign
          </a>
          <Field label="Label" hint="For your reference, e.g. who receives it."><input name="label" className={inputCls} maxLength={120} placeholder="Aurora — marketing manager" /></Field>
          <Field label="Expires (optional)" hint="The link stops working after this day."><input name="expires" type="date" className={inputCls} /></Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={pending}><KeyRound className="h-4 w-4" /> {pending ? "Generating…" : "Generate"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!created} onClose={() => setCreated(null)} title="Link created">
        {created && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">Copy it now. For security the full link is never shown again.</p>
            <div className="break-all rounded-lg border border-white/10 bg-ink-900 p-3 font-mono text-sm text-white">{created.url}</div>
            <p className="text-sm text-zinc-400">
              Press <span className="font-semibold text-white">Send on WhatsApp</span>, pick the client&apos;s chat and press Send.
              The message has the link and their campaign ID{" "}
              <span className="font-mono text-white">{created.metaCampaignId}</span>.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => copy(created.url)}><Copy className="h-4 w-4" /> Copy link</Button>
              <Button variant="secondary" onClick={() => copy(clientMessage(created.url, created.metaCampaignId))}>
                <Copy className="h-4 w-4" /> Copy message for client
              </Button>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(clientMessage(created.url, created.metaCampaignId))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-black hover:brightness-95"
              >
                <MessageCircle className="h-4 w-4" /> Send on WhatsApp
              </a>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!confirmRevoke} onClose={() => setConfirmRevoke(null)} title="Revoke this link?">
        <p className="text-sm text-zinc-400">
          “{confirmRevoke?.label}” will stop working immediately. This can&apos;t be undone; you can generate a new link later.
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmRevoke(null)}>Cancel</Button>
          <Button
            disabled={pending}
            onClick={() => {
              const target = confirmRevoke;
              if (!target) return;
              start(async () => {
                const res = await revokeLink(target.id);
                if (!res.ok) return setError(res.error);
                setConfirmRevoke(null);
                show("Link revoked");
              });
            }}
          >
            {pending ? "Revoking…" : "Revoke link"}
          </Button>
        </div>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
