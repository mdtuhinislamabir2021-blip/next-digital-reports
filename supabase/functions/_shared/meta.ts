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

export interface DailyRow {
  date: string;
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  link_clicks: number;
  messages: number;
  engagement: number;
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
  };
}

export const INSIGHT_FIELDS = "spend,impressions,reach,clicks,inline_link_clicks,actions";

export function dailyInsightsUrl(campaignId: string, since: string, until: string): string {
  const p = new URLSearchParams({
    fields: INSIGHT_FIELDS,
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
