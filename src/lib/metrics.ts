import type { CampaignTotals, DailyInsight } from "./types";

/** A day's Ads Manager result; before Meta's number was synced, messages. */
export function dayResults(r: DailyInsight): number {
  return r.results ?? r.messages;
}

/** Plain-language name of what Ads Manager counts as a result. */
export function resultLabel(indicator: string | null | undefined): { label: string; unit: string } {
  const i = (indicator ?? "").toLowerCase();
  if (!i || i.includes("messaging_conversation_started") || i.includes("messaging_first_reply") || i.includes("total_messaging_connection"))
    return { label: "মেসেজ", unit: "মেসেজ" };
  if (i.includes("purchase")) return { label: "পারচেজ (বিক্রি)", unit: "পারচেজ" };
  if (i.includes("add_to_cart")) return { label: "অ্যাড টু কার্ট", unit: "অ্যাড টু কার্ট" };
  if (i.includes("initiate_checkout") || i.includes("initiated_checkout")) return { label: "চেকআউট শুরু", unit: "চেকআউট" };
  if (i.includes("lead")) return { label: "লিড", unit: "লিড" };
  if (i.includes("landing_page_view")) return { label: "ল্যান্ডিং পেজ ভিউ", unit: "পেজ ভিউ" };
  if (i.includes("link_click")) return { label: "লিংক ক্লিক", unit: "ক্লিক" };
  if (i.includes("thruplay") || i.includes("video_view")) return { label: "ভিডিও ভিউ", unit: "ভিউ" };
  if (i.includes("post_engagement") || i.includes("engagement")) return { label: "এনগেজমেন্ট", unit: "এনগেজমেন্ট" };
  if (i.includes("like")) return { label: "পেজ লাইক", unit: "লাইক" };
  if (i.includes("reach")) return { label: "রিচ", unit: "জন" };
  if (i.includes("impression")) return { label: "ইম্প্রেশন", unit: "ইম্প্রেশন" };
  return { label: "রেজাল্ট", unit: "রেজাল্ট" };
}

/** The result type of a campaign: the latest day Meta named one. */
export function campaignResultIndicator(rows: DailyInsight[]): string | null {
  for (let k = rows.length - 1; k >= 0; k--) if (rows[k].resultIndicator) return rows[k].resultIndicator!;
  return null;
}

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
      results: a.results + dayResults(r),
      purchases: a.purchases + (r.purchases ?? 0),
      purchaseValue: a.purchaseValue + (r.purchaseValue ?? 0),
    }),
    { spendUsd: 0, impressions: 0, clicks: 0, linkClicks: 0, messages: 0, engagement: 0, results: 0, purchases: 0, purchaseValue: 0 },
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
