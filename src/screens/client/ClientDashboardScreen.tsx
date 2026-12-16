"use client";

import { Lock } from "lucide-react";
import { useMemo } from "react";
import { ClientShell } from "@/components/layout/ClientShell";
import { NavLink } from "@/lib/nav/NavContext";
import { campaignById, clientById, MOCK_TODAY, mockDailyInsights } from "@/lib/mock/data";
import { useProtoSession } from "@/lib/prototypeSession";
import { ReportView } from "./ReportView";

/** PROTOTYPE ONLY: the client report filled with invented mock data. */
export function ClientDashboardScreen({ token }: { token?: string }) {
  const session = useProtoSession();
  const campaign = session?.verifiedCampaignId ? campaignById(session.verifiedCampaignId) : undefined;
  const daily = useMemo(() => (campaign ? mockDailyInsights(campaign.id) : []), [campaign]);

  if (session === undefined) return <ClientShell><div className="h-96" /></ClientShell>;

  if (!campaign || (token && session?.token !== token)) {
    return (
      <ClientShell>
        <div className="mx-auto max-w-md py-16 text-center">
          <Lock className="mx-auto h-10 w-10 text-brand" />
          <h1 className="mt-4 text-2xl font-bold">Enter your campaign ID first</h1>
          <p className="mt-2 text-zinc-400">For your security, this report opens only after you confirm your campaign ID.</p>
          <NavLink to="client-access" token={token} className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand px-5 text-sm font-semibold text-white">
            Go to access page
          </NavLink>
        </div>
      </ClientShell>
    );
  }

  // Prototype approximation of Meta's per-period (de-duplicated) reach.
  const approx = (days: number) =>
    Math.min(campaign.lifetimeReach, Math.round(daily.slice(-days).reduce((a, r) => a + r.reach, 0) * 0.55));
  return (
    <ReportView
      banner
      data={{
        clientName: clientById(campaign.clientId)?.name ?? "",
        campaign: {
          name: campaign.name,
          metaCampaignId: campaign.metaCampaignId,
          status: campaign.status,
          lastSyncedAt: campaign.lastSyncedAt,
          lifetimeReach: campaign.lifetimeReach,
        },
        daily,
        periodReach: { today: approx(1), last_7d: approx(7), last_30d: approx(30), lifetime: campaign.lifetimeReach },
        today: MOCK_TODAY,
      }}
    />
  );
}
