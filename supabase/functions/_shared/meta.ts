/**
 * Pure helpers for talking to the Meta Marketing API. No Deno or Node APIs
 * here, so the same file runs in the Edge Functions and in the unit tests.
 */

export const GRAPH_VERSION = "v26.0";
export const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

/** "Messages" = new messaging conversations started (Meta's standard metric). */
export const MESSAGES_ACTION = "onsite_conversion.messaging_conversation_started_7d";
/** "Engagement" = post engagement (reactions, comments, shares, clicks...). */
export const ENGAGEMENT_ACTION = "post_engagement";

/** Report "today" is counted in this time zone (same as the report page). */
export const REPORT_TIME_ZONE = "Asia/Dhaka";

export function todayIn(timeZone: string, now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
}

export function addDays(iso: string, n: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const isCampaignId = (v: string) => /^[0-9]{6,25}$/.test(v);
export const isAdAccountId = (v: string) => /^act_[0-9]{5,25}$/.test(v);

type Action = { action_type?: string; value?: string | number };

export function actionValue(actions: unknown, type: string): number {
  if (!Array.isArray(actions)) return 0;
  const hit = (actions as Action[]).find((a) => a && a.action_type === type);
  const n = Number(hit?.value ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

const int = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
};
const money = (v: unknown) => {
  const n = Number(v ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0;
};

/** Ads Manager's "Purchases" column first, then the older pixel-only names. */
export const PURCHASE_ACTIONS = ["omni_purchase", "purchase", "offsite_conversion.fb_pixel_purchase", "onsite_web_purchase"];

/** First purchase action type Meta reported, with its count and value. */
export function purchaseStats(actions: unknown, actionValues: unknown): { purchases: number; value: number } {
  for (const type of PURCHASE_ACTIONS) {
    const n = actionValue(actions, type);
    if (n > 0) {
      const hit = Array.isArray(actionValues) ? (actionValues as Action[]).find((a) => a && a.action_type === type) : undefined;
      return { purchases: n, value: money(hit?.value) };
    }
  }
  return { purchases: 0, value: 0 };
}

/**
 * Meta's "results" field, the same number as Ads Manager's "Results" column:
 * [{ indicator: "actions:onsite_conversion.messaging_conversation_started_7d",
 *    values: [{ value: "12", attribution_windows: ["default"] }] }]
 * Returns null when Meta sent nothing usable, so callers can tell
 * "no results field" apart from "zero results".
 */
export function parseResults(results: unknown): { value: number; indicator: string | null } | null {
  if (!Array.isArray(results) || results.length === 0) return null;
  const first = results[0] as { indicator?: unknown; values?: { value?: unknown; attribution_windows?: unknown }[] };
  if (!first || typeof first !== "object") return null;
  const indicator = typeof first.indicator === "string" ? first.indicator.slice(0, 200) : null;
  const vals = Array.isArray(first.values) ? first.values : [];
  const pick = vals.find((v) => Array.isArray(v?.attribution_windows) && (v.attribution_windows as unknown[]).includes("default")) ?? vals[0];
  return { value: int(pick?.value), indicator };
}

export interface DailyRow {
  date: string;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  link_clicks: number;
  messages: number;
  engagement: number;
  purchases: number;
  purchase_value: number;
}

/** One row of /{campaign}/insights?time_increment=1 into our daily row. */
export function parseDailyInsight(row: Record<string, unknown>): DailyRow | null {
  const date = String(row.date_start ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  return {
    date,
    spend: money(row.spend),
    impressions: int(row.impressions),
    reach: int(row.reach),
    clicks: int(row.clicks),
    link_clicks: int(row.inline_link_clicks),
    messages: actionValue(row.actions, MESSAGES_ACTION),
    engagement: actionValue(row.actions, ENGAGEMENT_ACTION),
    ...(({ purchases, value }) => ({ purchases, purchase_value: value }))(purchaseStats(row.actions, row.action_values)),
  };
}

export const INSIGHT_FIELDS = "spend,impressions,reach,clicks,inline_link_clicks,actions,action_values";
/** Asked for separately, so an error on this newer field can't stop the main sync. */
export const RESULT_FIELDS = "results";

export function dailyInsightsUrl(campaignId: string, since: string, until: string, fields = INSIGHT_FIELDS): string {
  const p = new URLSearchParams({
    fields,
    time_increment: "1",
    time_range: JSON.stringify({ since, until }),
    limit: "500",
  });
  return `${GRAPH}/${campaignId}/insights?${p}`;
}

/** Reach per period must come from Meta (people are counted once per period). */
export function periodReachUrl(campaignId: string, range: { since: string; until: string } | "maximum"): string {
  const p = new URLSearchParams({ fields: "reach,frequency" });
  if (range === "maximum") p.set("date_preset", "maximum");
  else p.set("time_range", JSON.stringify(range));
  return `${GRAPH}/${campaignId}/insights?${p}`;
}

/** The four report periods, matching the report page ("today" inclusive). */
export function periodRanges(today: string) {
  return {
    today: { since: today, until: today },
    last_7d: { since: addDays(today, -6), until: today },
    last_30d: { since: addDays(today, -29), until: today },
    lifetime: "maximum" as const,
  };
}

/** Meta error codes that mean the token no longer works. */
export function isTokenError(err: { code?: number; error_subcode?: number } | undefined): boolean {
  return !!err && (err.code === 190 || err.code === 102 || err.error_subcode === 463 || err.error_subcode === 460);
}

/** The ad account a campaign belongs to must be one we have on file. */
export function sameAdAccount(metaAccountId: string | undefined, ourAccountId: string): boolean {
  if (!metaAccountId) return false;
  const a = metaAccountId.startsWith("act_") ? metaAccountId : `act_${metaAccountId}`;
  return a === ourAccountId;
}

/** Hex SHA-256 / HMAC-SHA256 with Web Crypto (works in Deno and Node 20+). */
export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hmacSha256Hex(key: string, text: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/* ------------------------- Delivery status ------------------------- */
// Ads Manager's "Delivery" column is not one Meta field. A campaign can be
// ACTIVE in the API while Ads Manager shows "In review" (its ads are being
// reviewed), "Completed" (its end date has passed) or "Rejected". This works
// it out the same way, from the campaign, its ad sets and its ads.

export type Delivery = "ACTIVE" | "IN_REVIEW" | "PROCESSING" | "COMPLETED" | "REJECTED" | "ERROR" | "OFF" | "DELETED" | "UNKNOWN";

/** Fields to ask Meta for, on a campaign (or on /act_x/campaigns). */
export const DELIVERY_FIELDS =
  "effective_status,start_time,stop_time,daily_budget,lifetime_budget,budget_remaining," +
  "adsets.limit(100){effective_status,start_time,end_time,daily_budget,lifetime_budget,promoted_object}," +
  "ads.limit(200){effective_status,creative{actor_id}}";

type Edge = {
  data?: {
    effective_status?: string; start_time?: string; end_time?: string; daily_budget?: string; lifetime_budget?: string;
    promoted_object?: { page_id?: string }; creative?: { actor_id?: string } }[];
} | undefined;
export interface DeliveryInput {
  effective_status?: string; start_time?: string; stop_time?: string; daily_budget?: string; lifetime_budget?: string;
  budget_remaining?: string; adsets?: Edge; ads?: Edge;
}

const OFF = ["PAUSED", "CAMPAIGN_PAUSED", "ADSET_PAUSED", "ARCHIVED", "DELETED"];
const REVIEW = ["PENDING_REVIEW"];
const PROCESS = ["IN_PROCESS", "PREAPPROVED", "PENDING_BILLING_INFO"];
const ended = (t: string | undefined, now: number) => !!t && Number.isFinite(Date.parse(t)) && Date.parse(t) <= now;

/** The Facebook Page the campaign advertises (from its ad sets or ads). */
export function campaignPageId(c: DeliveryInput): string | null {
  const ok = (v: unknown) => (typeof v === "string" && /^[0-9]{5,25}$/.test(v) ? v : null);
  for (const s of c.adsets?.data ?? []) { const id = ok(s.promoted_object?.page_id); if (id) return id; }
  for (const a of c.ads?.data ?? []) { const id = ok(a.creative?.actor_id); if (id) return id; }
  return null;
}

export function deliveryStatus(c: DeliveryInput, now = Date.now()): Delivery {
  const eff = c.effective_status ?? "";
  if (eff === "DELETED" || eff === "ARCHIVED") return "DELETED";
  if (OFF.includes(eff)) return "OFF";
  if (ended(c.stop_time, now)) return "COMPLETED";
  if (REVIEW.includes(eff)) return "IN_REVIEW";
  if (PROCESS.includes(eff)) return "PROCESSING";
  if (eff === "DISAPPROVED") return "REJECTED";
  if (eff === "WITH_ISSUES") return "ERROR";
  if (eff !== "ACTIVE") return "UNKNOWN";

  // A lifetime campaign budget that is fully spent: Ads Manager says Completed.
  if (Number(c.lifetime_budget ?? 0) > 0 && c.budget_remaining !== undefined && Number(c.budget_remaining) <= 0) return "COMPLETED";

  // Campaign is on. Look at the ad sets that are switched on.
  const sets = (c.adsets?.data ?? []).filter((s) => !OFF.includes(s.effective_status ?? ""));
  if (c.adsets?.data && c.adsets.data.length > 0) {
    if (sets.length === 0) return "OFF";
    if (sets.every((s) => ended(s.end_time, now))) return "COMPLETED";
  }

  // Then the ads that are switched on. One running ad makes it Active.
  // No ad sets or no ads at all: nothing can deliver (Ads Manager: not delivering).
  if (!c.adsets?.data || c.adsets.data.length === 0) return "OFF";
  const ads = (c.ads?.data ?? []).map((a) => a.effective_status ?? "").filter((s) => !OFF.includes(s));
  if (!c.ads?.data || c.ads.data.length === 0) return "OFF";
  if (ads.length === 0) return "OFF";
  if (ads.includes("ACTIVE")) return "ACTIVE";
  if (ads.some((s) => REVIEW.includes(s))) return "IN_REVIEW";
  if (ads.some((s) => PROCESS.includes(s))) return "PROCESSING";
  if (ads.includes("DISAPPROVED")) return "REJECTED";
  if (ads.includes("WITH_ISSUES")) return "ERROR";
  return "ACTIVE";
}

/* ------------------------- Schedule and budget ------------------------- */
// What Ads Manager shows as the campaign's start date, end date and budget.
// The budget sits on the campaign (Advantage campaign budget) or on its ad
// sets. Meta gives amounts in the currency's smallest unit (cents for USD).

/** Currencies Meta counts in whole units (no cents). */
const WHOLE_UNIT_CURRENCIES = ["CLP", "COP", "CRC", "HUF", "IDR", "ISK", "JPY", "KRW", "PYG", "TWD", "VND"];

export function budgetFromMinor(v: unknown, currency = "USD"): number {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return WHOLE_UNIT_CURRENCIES.includes(currency.toUpperCase()) ? Math.round(n) : Math.round(n) / 100;
}

export interface Schedule {
  start: string | null;
  end: string | null;
  /** Total budget for the whole campaign, or null when it has none. */
  lifetimeBudget: number | null;
  /** Budget per day, or null when it has none. */
  dailyBudget: number | null;
}

const validTime = (t: string | undefined) => (t && Number.isFinite(Date.parse(t)) ? new Date(t).toISOString() : null);

export function campaignSchedule(c: DeliveryInput, currency = "USD"): Schedule {
  const all = c.adsets?.data ?? [];
  const on = all.filter((s) => !OFF.includes(s.effective_status ?? ""));
  const sets = on.length > 0 ? on : all;

  const starts = [validTime(c.start_time), ...sets.map((s) => validTime(s.start_time))].filter((t): t is string => !!t);
  const start = validTime(c.start_time) ?? (starts.length ? starts.sort()[0] : null);

  let end = validTime(c.stop_time);
  if (!end && sets.length > 0) {
    const ends = sets.map((s) => validTime(s.end_time));
    // Only a real end date when every ad set has one.
    if (ends.every((t) => !!t)) end = (ends as string[]).sort().at(-1) ?? null;
  }

  const campLife = budgetFromMinor(c.lifetime_budget, currency);
  const campDaily = budgetFromMinor(c.daily_budget, currency);
  if (campLife > 0 || campDaily > 0) {
    return { start, end, lifetimeBudget: campLife || null, dailyBudget: campDaily || null };
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  const life = round(sets.reduce((a, s) => a + budgetFromMinor(s.lifetime_budget, currency), 0));
  const daily = round(sets.reduce((a, s) => a + budgetFromMinor(s.daily_budget, currency), 0));
  return { start, end, lifetimeBudget: life || null, dailyBudget: daily || null };
}
