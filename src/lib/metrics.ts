import type { CampaignTotals, DailyInsight } from "./types";

/**
 * Totals are summed from daily rows. Ratios (CTR, CPC, CPM) are recomputed
 * from the summed totals rather than averaged, which would be wrong.
 * Reach cannot be summed across days, so lifetime reach is passed in.
 */
export function computeTotals(rows: DailyInsight[], lifetimeReach: number): CampaignTotals {
  const t = rows.reduce(
    (a, r) => ({
      spendUsd: a.spendUsd + r.spendUsd,
      impressions: a.impressions + r.impressions,
      clicks: a.clicks + r.clicks,
      linkClicks: a.linkClicks + r.linkClicks,
      messages: a.messages + r.messages,
      engagement: a.engagement + r.engagement,
    }),
    { spendUsd: 0, impressions: 0, clicks: 0, linkClicks: 0, messages: 0, engagement: 0 },
  );
  return {
    ...t,
    reach: lifetimeReach,
    // Same definitions as Meta's ctr / cpc fields (based on all clicks).
    ctr: t.impressions ? (t.clicks / t.impressions) * 100 : 0,
    cpc: t.clicks ? t.spendUsd / t.clicks : 0,
    cpm: t.impressions ? (t.spendUsd / t.impressions) * 1000 : 0,
  };
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const int = new Intl.NumberFormat("en-US");
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

export const fmt = {
  usd: (n: number) => usd.format(n),
  int: (n: number) => int.format(Math.round(n)),
  compact: (n: number) => compact.format(n),
  pct: (n: number) => `${n.toFixed(2)}%`,
  dateTime: (iso: string) =>
    new Date(iso).toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }),
  date: (iso: string) =>
    new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
  shortDate: (iso: string) =>
    new Date(iso + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" }),
};
