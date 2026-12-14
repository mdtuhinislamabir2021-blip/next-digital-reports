"use client";

import { AlertTriangle, ArrowRight, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { ClientShell } from "@/components/layout/ClientShell";
import { Button, Field, inputCls } from "@/components/ui";
import { useNav } from "@/lib/nav/NavContext";
import { campaignById, clientById, linkByToken, mockReportLinks } from "@/lib/mock/data";
import { useProtoSession, writeSession } from "@/lib/prototypeSession";

const MAX_TRIES = 5;

/**
 * Client gate. Production flow: POST /api/report/verify { token, campaignId }
 * → server hashes token, checks link (not revoked/expired), compares campaign
 * ID in constant time, rate-limits, then sets an HttpOnly cookie.
 * The prototype does the same comparison against mock data in the browser.
 */
export function ClientAccessScreen({ token: tokenProp }: { token?: string }) {
  const { go } = useNav();
  const session = useProtoSession();
  // App mode: token comes from the URL. Preview mode: from the link the admin opened.
  const token = tokenProp ?? (session === undefined ? "" : session?.token ?? mockReportLinks[0].token);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tries, setTries] = useState(0);

  const link = token ? linkByToken(token) : undefined;
  const campaign = link ? campaignById(link.campaignId) : undefined;
  const client = campaign ? clientById(campaign.clientId) : undefined;
  const locked = tries >= MAX_TRIES;

  if (token && (!link || link.revoked)) {
    return (
      <ClientShell>
        <div className="mx-auto max-w-md py-16 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-brand" />
          <h1 className="mt-4 text-2xl font-bold">This report link is not active</h1>
          <p className="mt-2 text-zinc-400">It may have expired or been revoked. Please contact your Next Digital account manager.</p>
        </div>
      </ClientShell>
    );
  }

  return (
    <ClientShell>
      <div className="mx-auto grid max-w-5xl items-center gap-10 py-6 lg:grid-cols-2 lg:py-16">
        <div>
          <p className="text-sm font-semibold text-brand">Campaign performance report</p>
          <h1 className="mt-3 text-[34px] font-extrabold leading-[1.05] tracking-tight sm:text-[44px]">
            Welcome{client ? `, ${client.name}` : ""}.
          </h1>
          <p className="mt-4 max-w-md text-zinc-400">
            Enter the Facebook Campaign ID your Next Digital manager shared with you to view your live results.
            No Facebook login needed.
          </p>
          <div className="mt-6 flex items-center gap-2 text-sm text-zinc-500">
            <ShieldCheck className="h-4 w-4 text-emerald-400" /> Private link. You can only see your own campaign.
          </div>
        </div>

        <form
          className="rounded-2xl border border-white/[.07] bg-ink-800 p-6 sm:p-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (locked || !campaign) return;
            if (value.trim() === campaign.metaCampaignId) {
              writeSession({ token, verifiedCampaignId: campaign.id });
              go("client-report", token);
            } else {
              setTries((t) => t + 1);
              setError("That campaign ID doesn't match this report link.");
            }
          }}
        >
          <Field label="Campaign ID">
            <input
              className={inputCls + " h-12 font-mono text-base"}
              inputMode="numeric"
              autoComplete="off"
              placeholder="e.g. 120210000000000"
              value={value}
              onChange={(e) => { setValue(e.target.value); setError(null); }}
              disabled={locked}
              required
            />
          </Field>
          {error && !locked && <p className="mt-3 text-sm text-red-400">{error} {MAX_TRIES - tries} tries left.</p>}
          {locked && <p className="mt-3 text-sm text-red-400">Too many attempts. Try again in 15 minutes.</p>}
          <Button type="submit" className="mt-5 h-12 w-full text-base" disabled={locked}>
            View my report <ArrowRight className="h-4 w-4" />
          </Button>
          {campaign && (
            <p className="mt-5 rounded-lg border border-dashed border-white/15 p-3 text-xs text-zinc-500">
              Prototype hint: this link&apos;s campaign ID is{" "}
              <button type="button" className="font-mono text-zinc-300 underline" onClick={() => setValue(campaign.metaCampaignId)}>
                {campaign.metaCampaignId}
              </button>
              . Try a different ID to see the error.
            </p>
          )}
        </form>
      </div>
    </ClientShell>
  );
}
