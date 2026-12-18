"use client";

import { Copy, KeyRound, MessageCircle, Plus, Share2, ShieldCheck } from "lucide-react";
import { useState, useTransition } from "react";
import { generateReportLink, revokeLink } from "@/lib/actions/admin";
import { AdminShell } from "@/components/layout/AdminShell";
import { Button, Card, Field, inputCls, Modal, PageHeader, StatusBadge, Table, Toast, useToast } from "@/components/ui";
import type { CampaignRow, ReportLinkRow } from "@/lib/data/admin";
import { fmt } from "@/lib/metrics";

/** The message the client gets. The link sits on its own line so WhatsApp makes it clickable. */
function clientMessage(url: string, campaignId: string): string {
  return [
    "আসসালামু আলাইকুম! Next Digital থেকে আপনার Facebook বিজ্ঞাপন ক্যাম্পেইনের রিপোর্ট।",
    "",
    `রিপোর্ট লিংক: ${url}`,
    `ক্যাম্পেইন আইডি: ${campaignId}`,
    "",
    "লিংকে ক্লিক করে ক্যাম্পেইন আইডিটি দিন। আইডিটা পরের মেসেজে আলাদা করে পাঠাচ্ছি, ওই মেসেজটা চেপে ধরে Copy করে লিংকের ঘরে Paste করলেই হবে।",
    "আপনার খরচ, মেসেজ, রিচ, এনগেজমেন্ট, শুরু ও শেষের তারিখ আর বাজেট সব দেখতে পাবেন।",
    "",
    "রিপোর্ট খোলার পর \"অ্যাপ হিসেবে ইনস্টল করুন\" চাপলে ফোনের হোম স্ক্রিনে রেখে দিতে পারবেন।",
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
    try { await navigator.clipboard.writeText(text); show("কপি হয়েছে"); }
    catch { show("কপি করা যায়নি। লিংকটি সিলেক্ট করে নিজে কপি করুন।"); }
  };

  // On phones: open the phone's own share sheet (WhatsApp, Messenger, SMS…).
  const share = async (text: string) => {
    if (typeof navigator.share === "function") {
      try { await navigator.share({ text }); } catch { /* closed by the user */ }
    } else {
      await copy(text);
    }
  };

  return (
    <AdminShell active="links" adminEmail={adminEmail}>
      <PageHeader
        title="রিপোর্ট লিংক"
        subtitle="প্রতিটি লিংকে একটি ক্যাম্পেইন দেখা যায়, আর ক্লায়েন্টকে সেই ক্যাম্পেইনের আইডি দিতে হয়।"
        action={<Button onClick={() => setOpen(true)} disabled={campaigns.length === 0}><Plus className="h-4 w-4" /> নতুন লিংক তৈরি করুন</Button>}
      />

      <div className="mb-4 flex items-start gap-3 rounded-xl border border-white/[.07] bg-ink-800 p-4 text-sm text-zinc-400">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
        <p>
          প্রতিটি লিংক নিরাপদ র‍্যান্ডম কোড দিয়ে তৈরি। পুরো লিংক শুধু তৈরির সময় একবার দেখানো হয়।
          বাতিল করলে লিংক সাথে সাথে বন্ধ হয়, আর ফেরানো যায় না। ক্লায়েন্ট বিরতিতে রাখলে তার সব লিংক বন্ধ থাকে।
        </p>
      </div>

      <Card>
        {links.length === 0 ? (
          <p className="py-10 text-center text-sm text-zinc-500">
            {campaigns.length === 0 ? "আগে একটি ক্যাম্পেইন যোগ করুন, তারপর তার রিপোর্ট লিংক তৈরি করুন।" : "এখনো কোনো রিপোর্ট লিংক নেই।"}
          </p>
        ) : (
          <Table head={["নাম", "ক্যাম্পেইন", "দেখা হয়েছে", "মেয়াদ", "অবস্থা", ""]}>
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
                    <div className="text-xs text-zinc-500">{l.clientName} · <span className="font-mono">আইডি {l.metaCampaignId}</span></div>
                  </td>
                  <td className="text-zinc-300">
                    {l.viewCount}
                    {l.lastViewedAt && <div className="text-xs text-zinc-500">শেষ দেখা {fmt.dateTime(l.lastViewedAt)}</div>}
                  </td>
                  <td className="text-zinc-400">{l.expiresAt ? fmt.date(l.expiresAt) : "মেয়াদ নেই"}</td>
                  <td><StatusBadge status={status} /></td>
                  <td>
                    {!l.revokedAt && (
                      <div className="flex justify-end">
                        <Button variant="danger" className="h-9 px-3" onClick={() => { setError(null); setConfirmRevoke(l); }}>বাতিল করুন</Button>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </Table>
        )}
      </Card>

      <Modal open={open} onClose={() => { setOpen(false); setError(null); }} title="ক্লায়েন্টের রিপোর্ট লিংক তৈরি">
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
              if (!res.ok || !res.data) return setError(res.ok ? "লিংক তৈরি করা যায়নি।" : res.error);
              setOpen(false);
              setError(null);
              setCreated(res.data);
            });
          }}
        >
          <Field
            label="ক্যাম্পেইন"
            hint={campaigns.length <= 1
              ? "শুধু আপনার যোগ করা ক্যাম্পেইন এখানে দেখা যায়। নিচের বাটন দিয়ে আরো যোগ করুন।"
              : `${campaigns.length}টি ক্যাম্পেইন। শুধু আপনার যোগ করা ক্যাম্পেইন এখানে দেখা যায়।`}
          >
            <select name="campaign" className={inputCls} required defaultValue="">
              <option value="" disabled>ক্লায়েন্ট আর ক্যাম্পেইন বেছে নিন…</option>
              {Array.from(new Set(campaigns.map((c) => c.clientName))).sort((a, b) => a.localeCompare(b)).map((client) => (
                <optgroup key={client} label={client}>
                  {campaigns.filter((c) => c.clientName === client).map((c) => (
                    <option key={c.id} value={c.id}>{c.name || c.metaCampaignId} · আইডি {c.metaCampaignId}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <a
            href="/admin/campaigns#add"
            className="flex items-center gap-2 rounded-lg border border-dashed border-brand/40 bg-brand/[.06] px-3 py-2.5 text-sm font-semibold text-white hover:bg-brand/10"
          >
            <Plus className="h-4 w-4 text-brand" /> নতুন ক্লায়েন্ট বা ক্যাম্পেইন যোগ করুন
          </a>
          <Field label="নাম (ঐচ্ছিক)" hint="আপনার চেনার জন্য, যেমন কাকে পাঠাচ্ছেন।"><input name="label" className={inputCls} maxLength={120} placeholder="যেমন Hair Life, মালিক" /></Field>
          <Field label="মেয়াদ শেষের তারিখ (ঐচ্ছিক)" hint="এই দিনের পর লিংকটি আর কাজ করবে না।"><input name="expires" type="date" className={inputCls} /></Field>
          {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>বাতিল</Button>
            <Button type="submit" disabled={pending}><KeyRound className="h-4 w-4" /> {pending ? "তৈরি হচ্ছে…" : "লিংক তৈরি করুন"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!created} onClose={() => setCreated(null)} title="লিংক তৈরি হয়েছে">
        {created && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-400">এখনই পাঠিয়ে দিন। নিরাপত্তার জন্য পুরো লিংক আর দেখানো হবে না।</p>
            <div className="break-all rounded-lg border border-white/10 bg-ink-900 p-3 font-mono text-sm text-white">{created.url}</div>
            <p className="text-sm text-zinc-400">দুটো মেসেজ পাঠাবেন, যাতে ক্লায়েন্ট চেপে ধরে শুধু আইডিটা কপি করতে পারে।</p>

            <div className="rounded-xl border border-white/10 bg-ink-900/60 p-4">
              <p className="text-sm font-semibold text-white">ধাপ ১: লিংকসহ মেসেজ</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(clientMessage(created.url, created.metaCampaignId))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-black hover:brightness-95"
                >
                  <MessageCircle className="h-4 w-4" /> WhatsApp-এ পাঠান
                </a>
                <Button variant="secondary" className="sm:hidden" onClick={() => share(clientMessage(created.url, created.metaCampaignId))}>
                  <Share2 className="h-4 w-4" /> অন্য অ্যাপে
                </Button>
                <Button variant="secondary" onClick={() => copy(clientMessage(created.url, created.metaCampaignId))}>
                  <Copy className="h-4 w-4" /> মেসেজ কপি
                </Button>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-ink-900/60 p-4">
              <p className="text-sm font-semibold text-white">
                ধাপ ২: শুধু ক্যাম্পেইন আইডি <span className="ml-1 font-mono text-brand">{created.metaCampaignId}</span>
              </p>
              <p className="mt-1 text-xs text-zinc-400">একই চ্যাটে আলাদা মেসেজে যাবে। ক্লায়েন্ট মেসেজটা চেপে ধরে Copy করলেই শুধু আইডি কপি হবে।</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(created.metaCampaignId)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#25D366] px-4 text-sm font-semibold text-black hover:brightness-95"
                >
                  <MessageCircle className="h-4 w-4" /> শুধু আইডি WhatsApp-এ
                </a>
                <Button variant="secondary" className="sm:hidden" onClick={() => share(created.metaCampaignId)}>
                  <Share2 className="h-4 w-4" /> অন্য অ্যাপে
                </Button>
                <Button variant="secondary" onClick={() => copy(created.metaCampaignId)}><Copy className="h-4 w-4" /> আইডি কপি</Button>
              </div>
            </div>

            <div className="flex justify-end">
              <Button variant="ghost" onClick={() => copy(created.url)}><Copy className="h-4 w-4" /> শুধু লিংক কপি</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!confirmRevoke} onClose={() => setConfirmRevoke(null)} title="লিংকটি বাতিল করবেন?">
        <p className="text-sm text-zinc-400">
          “{confirmRevoke?.label}” সাথে সাথে বন্ধ হয়ে যাবে। এটা আর ফেরানো যাবে না, তবে পরে নতুন লিংক তৈরি করতে পারবেন।
        </p>
        {error && <p role="alert" className="mt-3 text-sm text-red-400">{error}</p>}
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmRevoke(null)}>না, রাখুন</Button>
          <Button
            disabled={pending}
            onClick={() => {
              const target = confirmRevoke;
              if (!target) return;
              start(async () => {
                const res = await revokeLink(target.id);
                if (!res.ok) return setError(res.error);
                setConfirmRevoke(null);
                show("লিংক বাতিল হয়েছে");
              });
            }}
          >
            {pending ? "বাতিল হচ্ছে…" : "হ্যাঁ, বাতিল করুন"}
          </Button>
        </div>
      </Modal>
      <Toast message={toast} />
    </AdminShell>
  );
}
