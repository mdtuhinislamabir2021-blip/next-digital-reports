// Shared domain types. These mirror the planned Supabase tables
// (see supabase/migrations once stage 2 starts).

export type CampaignStatus = "ACTIVE" | "PAUSED" | "ARCHIVED" | "IN_REVIEW";
export type ClientStatus = "active" | "paused";

export interface Client {
  id: string;
  name: string;
  company: string;
  contactEmail: string;
  status: ClientStatus;
  createdAt: string; // ISO date
}

export interface AdAccount {
  id: string;
  metaAdAccountId: string; // act_...
  name: string;
  currency: string;
}

export interface Campaign {
  id: string;
  clientId: string;
  adAccountId: string;
  metaCampaignId: string;
  name: string;
  objective: string;
  status: CampaignStatus;
  lastSyncedAt: string; // ISO datetime
  lifetimeReach: number;
}

export interface ReportLink {
  id: string;
  campaignId: string;
  /** Prototype only. Production stores a SHA-256 hash, never the raw token. */
  token: string;
  label: string;
  createdAt: string;
  expiresAt: string | null;
  revoked: boolean;
  viewCount: number;
  lastViewedAt: string | null;
}

export interface DailyInsight {
  date: string; // YYYY-MM-DD
  spendUsd: number;
  impressions: number;
  reach: number;
  clicks: number; // all clicks (Meta "clicks")
  linkClicks: number;
  messages: number;
  engagement: number;
  /** Ads Manager "Results" for the day (Meta's results field). null = not synced yet. */
  results?: number | null;
  /** What a result is, e.g. "actions:offsite_conversion.fb_pixel_purchase". */
  resultIndicator?: string | null;
  /** Website / shop purchases and their value in the ad account currency. */
  purchases?: number;
  purchaseValue?: number;
}

export interface SyncRun {
  id: string;
  startedAt: string;
  finishedAt: string;
  status: "success" | "partial" | "failed";
  campaignsSynced: number;
  error?: string;
}

export interface CampaignTotals {
  spendUsd: number;
  messages: number;
  /** Ads Manager "Results"; days without Meta's number fall back to messages. */
  results: number;
  purchases: number;
  purchaseValue: number;
  reach: number;
  impressions: number;
  engagement: number;
  clicks: number;
  linkClicks: number;
  ctr: number; // percent
  cpc: number; // USD
  cpm: number; // USD
}
