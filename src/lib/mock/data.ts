/**
 * ⚠️ PROTOTYPE MOCK DATA — NOT REAL CAMPAIGN DATA.
 * Every value here is invented for the stage-1 clickable prototype.
 * Production reads exclusively from Supabase, populated by the Meta sync job.
 */
import { assertPrototype } from "./guard";
import type { AdAccount, Campaign, Client, DailyInsight, ReportLink, SyncRun } from "../types";

assertPrototype();

// Fixed "today" so the prototype renders the same everywhere.
export const MOCK_TODAY = "2026-12-14";

export const mockClients: Client[] = [
  { id: "cl_1", name: "Aurora Skincare", company: "Aurora Beauty Ltd.", contactEmail: "marketing@aurora.example", status: "active", createdAt: "2026-08-02" },
  { id: "cl_2", name: "Urban Bites", company: "Urban Bites Restaurants", contactEmail: "owner@urbanbites.example", status: "active", createdAt: "2026-09-15" },
  { id: "cl_3", name: "Nova Realty", company: "Nova Real Estate Group", contactEmail: "ads@novarealty.example", status: "active", createdAt: "2026-10-01" },
  { id: "cl_4", name: "PeakFit Gym", company: "PeakFit Fitness", contactEmail: "hello@peakfit.example", status: "paused", createdAt: "2026-06-20" },
];

export const mockAdAccounts: AdAccount[] = [
  { id: "aa_1", metaAdAccountId: "act_1029384756", name: "Next Digital — Main", currency: "USD" },
  { id: "aa_2", metaAdAccountId: "act_5647382910", name: "Nova Realty (client-owned)", currency: "USD" },
];

export const mockCampaigns: Campaign[] = [
  { id: "cp_1", adAccountId: "aa_1", clientId: "cl_1", metaCampaignId: "120210000000001", name: "Winter Glow Sale — Messages", objective: "OUTCOME_ENGAGEMENT", status: "ACTIVE", lastSyncedAt: "2026-12-14T12:00:00Z", lifetimeReach: 184320 },
  { id: "cp_2", adAccountId: "aa_1", clientId: "cl_1", metaCampaignId: "120210000000002", name: "New Serum Launch — Traffic", objective: "OUTCOME_TRAFFIC", status: "PAUSED", lastSyncedAt: "2026-12-14T12:00:00Z", lifetimeReach: 96210 },
  { id: "cp_3", adAccountId: "aa_1", clientId: "cl_2", metaCampaignId: "120210000000003", name: "Weekend Delivery Promo", objective: "OUTCOME_ENGAGEMENT", status: "ACTIVE", lastSyncedAt: "2026-12-14T12:00:00Z", lifetimeReach: 241880 },
  { id: "cp_4", adAccountId: "aa_2", clientId: "cl_3", metaCampaignId: "120210000000004", name: "Lakeview Apartments — Leads via Messenger", objective: "OUTCOME_LEADS", status: "ACTIVE", lastSyncedAt: "2026-12-14T12:00:00Z", lifetimeReach: 77430 },
  { id: "cp_5", adAccountId: "aa_1", clientId: "cl_4", metaCampaignId: "120210000000005", name: "New Year Membership", objective: "OUTCOME_ENGAGEMENT", status: "IN_REVIEW", lastSyncedAt: "2026-12-14T09:00:00Z", lifetimeReach: 0 },
];

export const mockReportLinks: ReportLink[] = [
  { id: "rl_1", campaignId: "cp_1", token: "demo-aurora-7Kq2", label: "Aurora — monthly report", createdAt: "2026-11-01", expiresAt: null, revoked: false, viewCount: 42, lastViewedAt: "2026-12-14T08:12:00Z" },
  { id: "rl_2", campaignId: "cp_3", token: "demo-urban-Pz81", label: "Urban Bites — owner", createdAt: "2026-11-20", expiresAt: "2027-01-31", revoked: false, viewCount: 17, lastViewedAt: "2026-12-13T19:40:00Z" },
  { id: "rl_3", campaignId: "cp_4", token: "demo-nova-Lm55", label: "Nova — sales team", createdAt: "2026-12-02", expiresAt: null, revoked: false, viewCount: 6, lastViewedAt: "2026-12-12T10:05:00Z" },
  { id: "rl_4", campaignId: "cp_2", token: "demo-aurora-old-Qa09", label: "Aurora — old agency contact", createdAt: "2026-09-10", expiresAt: null, revoked: true, viewCount: 9, lastViewedAt: "2026-10-02T15:00:00Z" },
];

export const mockSyncRuns: SyncRun[] = [
  { id: "sr_6", startedAt: "2026-12-14T12:00:00Z", finishedAt: "2026-12-14T12:00:41Z", status: "success", campaignsSynced: 5 },
  { id: "sr_5", startedAt: "2026-12-14T09:00:00Z", finishedAt: "2026-12-14T09:00:38Z", status: "success", campaignsSynced: 5 },
  { id: "sr_4", startedAt: "2026-12-14T06:00:00Z", finishedAt: "2026-12-14T06:01:02Z", status: "partial", campaignsSynced: 4, error: "Campaign 120210000000005: rate limited (code 17), retried next run" },
  { id: "sr_3", startedAt: "2026-12-14T03:00:00Z", finishedAt: "2026-12-14T03:00:35Z", status: "success", campaignsSynced: 5 },
  { id: "sr_2", startedAt: "2026-12-14T00:00:00Z", finishedAt: "2026-12-14T00:00:37Z", status: "success", campaignsSynced: 5 },
];

export const mockMetaConnection = {
  connected: true,
  adAccountId: "act_1029384756",
  accountName: "Next Digital — Main Ad Account",
  currency: "USD",
  tokenType: "System User",
  tokenLast4: "Zx9Q",
  permissions: ["ads_read", "business_management"],
  connectedAt: "2026-11-01T10:00:00Z",
  apiVersion: "v26.0",
};

// Deterministic pseudo-random generator so charts look the same on every load.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const profiles: Record<string, { spend: number; cpm: number; ctr: number; msgRate: number; engRate: number; start: number }> = {
  cp_1: { spend: 85, cpm: 6.2, ctr: 1.6, msgRate: 0.09, engRate: 0.045, start: 45 },
  cp_2: { spend: 60, cpm: 5.1, ctr: 2.4, msgRate: 0.01, engRate: 0.03, start: 80 },
  cp_3: { spend: 120, cpm: 4.4, ctr: 1.9, msgRate: 0.12, engRate: 0.05, start: 70 },
  cp_4: { spend: 70, cpm: 9.8, ctr: 1.1, msgRate: 0.15, engRate: 0.025, start: 98 },
  cp_5: { spend: 0, cpm: 0, ctr: 0, msgRate: 0, engRate: 0, start: 120 },
};

/** Daily rows for the campaign lifetime (up to 120 days, trimmed to days the campaign ran). */
export function mockDailyInsights(campaignId: string, days = 120): DailyInsight[] {
  const p = profiles[campaignId];
  if (!p) return [];
  const rand = seeded(campaignId.split("").reduce((a, c) => a + c.charCodeAt(0), 0) * 97);
  const out: DailyInsight[] = [];
  const end = new Date(MOCK_TODAY + "T00:00:00Z");
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - i);
    const dayIndex = days - 1 - i;
    const paused = campaignId === "cp_2" && i < 6;
    const active = dayIndex >= p.start && !paused;
    const weekend = [0, 6].includes(d.getUTCDay()) ? 1.15 : 1;
    const spend = active ? p.spend * weekend * (0.75 + rand() * 0.5) : 0;
    const impressions = p.cpm ? (spend / p.cpm) * 1000 : 0;
    const linkClicks = impressions * (p.ctr / 100) * (0.85 + rand() * 0.3);
    if (dayIndex < p.start) continue;
    out.push({
      date: d.toISOString().slice(0, 10),
      spendUsd: Math.round(spend * 100) / 100,
      impressions: Math.round(impressions),
      reach: Math.round(impressions * (0.62 + rand() * 0.1)),
      clicks: Math.round(linkClicks * (1.45 + rand() * 0.3)),
      linkClicks: Math.round(linkClicks),
      messages: Math.round(linkClicks * p.msgRate * 4 * (0.7 + rand() * 0.6)),
      engagement: Math.round(impressions * p.engRate * (0.8 + rand() * 0.4)),
    });
  }
  return out;
}

export const clientById = (id: string) => mockClients.find((c) => c.id === id);
export const campaignById = (id: string) => mockCampaigns.find((c) => c.id === id);
export const linkByToken = (token: string) => mockReportLinks.find((l) => l.token === token);

/** Sidebar card for the prototype admin shell. */
export const mockShellAccount = { ok: true, title: mockMetaConnection.accountName, subtitle: mockMetaConnection.adAccountId };
