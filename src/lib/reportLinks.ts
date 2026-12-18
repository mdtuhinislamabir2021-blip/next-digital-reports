import "server-only";
import { cookies } from "next/headers";
import { createSupabasePublicClient } from "@/lib/supabase/public";
import type { DailyInsight } from "@/lib/types";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  generateReportToken,
  hashReportToken,
  isWellFormedToken,
  normaliseCampaignId,
  tokenHint,
} from "@/lib/security/tokens";

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */
export const REPORT_COOKIE = "nd_report";
export const REPORT_SESSION_HOURS = 12;

/* ------------------------------------------------------------------ *
 * Admin side (runs AS the signed-in admin, so RLS applies)
 * ------------------------------------------------------------------ */

/**
 * Creates a link for one campaign. Returns the raw token ONCE; only its
 * SHA-256 hash is saved. Caller must have run requireAdmin().
 */
export async function createReportLink(input: {
  adminId: string;
  campaignId: string;
  label: string;
  expiresAt: string | null;
}): Promise<{ id: string; token: string }> {
  const supabase = await createSupabaseServerClient();
  const token = generateReportToken();
  const expires = input.expiresAt ? new Date(input.expiresAt) : null;
  if (expires && (Number.isNaN(expires.getTime()) || expires.getTime() <= Date.now())) {
    throw new Error("মেয়াদের তারিখ ভবিষ্যতের হতে হবে।");
  }
  const { data, error } = await supabase
    .from("report_links")
    .insert({
      campaign_id: input.campaignId,
      token_hash: hashReportToken(token),
      token_hint: tokenHint(token),
      label: input.label.trim().slice(0, 120) || "ক্লায়েন্ট রিপোর্ট",
      expires_at: expires?.toISOString() ?? null,
      created_by: input.adminId,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("রিপোর্ট লিংক তৈরি করা যায়নি।");
  await supabase.from("audit_log").insert({
    admin_id: input.adminId,
    action: "report_link.create",
    target_type: "report_link",
    target_id: data.id,
    details: { campaign_id: input.campaignId, expires_at: expires?.toISOString() ?? null },
  });
  return { id: data.id as string, token };
}

/** Revokes a link immediately. A revoked link can never be restored. */
export async function revokeReportLink(adminId: string, linkId: string): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("report_links")
    .update({ revoked_at: new Date().toISOString(), revoked_by: adminId })
    .eq("id", linkId)
    .is("revoked_at", null);
  if (error) throw new Error("রিপোর্ট লিংক বাতিল করা যায়নি।");
  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "report_link.revoke",
    target_type: "report_link",
    target_id: linkId,
  });
}

/** Changes (or removes) a link's expiry date. */
export async function setReportLinkExpiry(adminId: string, linkId: string, expiresAt: string | null): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("report_links")
    .update({ expires_at: expiresAt ? new Date(expiresAt).toISOString() : null })
    .eq("id", linkId);
  if (error) throw new Error("মেয়াদের তারিখ আপডেট করা যায়নি।");
  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "report_link.set_expiry",
    target_type: "report_link",
    target_id: linkId,
    details: { expires_at: expiresAt },
  });
}

/* ------------------------------------------------------------------ *
 * Client side (no login). Uses only the public key: the database
 * functions report_gate / verify_report_access / report_session_campaign
 * do the checks (see supabase/migrations/20261216000001_*.sql).
 * ------------------------------------------------------------------ */

export type GateInfo =
  | { state: "active"; clientName: string }
  | { state: "inactive" };

/**
 * For the /r/[token] page: is this link usable? Reveals only the client's
 * display name, never campaign data or the campaign ID.
 */
export async function getReportGate(token: string): Promise<GateInfo> {
  if (!isWellFormedToken(token)) return { state: "inactive" };
  const { data, error } = await createSupabasePublicClient().rpc("report_gate", { p_token_hash: hashReportToken(token) });
  if (error) throw new Error("Could not check the report link.");
  return typeof data === "string" && data ? { state: "active", clientName: data } : { state: "inactive" };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "rate_limited" };

/**
 * The campaign-ID check. All failures look the same to the visitor.
 * On success a new random session token is stored (hashed) in the
 * database and the raw token goes into an HttpOnly cookie scoped to
 * this link only.
 */
export async function verifyReportAccess(token: string, campaignIdInput: unknown, ip: string): Promise<VerifyResult> {
  const sessionToken = generateReportToken();
  const { data, error } = await createSupabasePublicClient().rpc("verify_report_access", {
    p_token_hash: hashReportToken(isWellFormedToken(token) ? token : "malformed"),
    p_campaign_id: normaliseCampaignId(campaignIdInput) ?? "",
    p_ip: ip || "unknown",
    p_session_hash: hashReportToken(sessionToken),
  });
  if (error) throw new Error("Could not verify the report link.");
  if (data === "rate_limited") return { ok: false, reason: "rate_limited" };
  if (data !== "ok" || !isWellFormedToken(token)) return { ok: false, reason: "invalid" };

  (await cookies()).set(REPORT_COOKIE, sessionToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: `/r/${token}`,
    maxAge: REPORT_SESSION_HOURS * 3600,
  });
  return { ok: true };
}

/**
 * For /r/[token]/dashboard: which campaign may this browser see?
 * The database re-checks the session AND the link every time, so revoking
 * or expiring a link, or pausing the client, takes effect immediately.
 * The campaign always comes from the database, never from the browser.
 */
export async function getVerifiedCampaign(token: string): Promise<{ campaignId: string; clientName: string } | null> {
  const sessionToken = (await cookies()).get(REPORT_COOKIE)?.value;
  if (!isWellFormedToken(token) || !sessionToken || !isWellFormedToken(sessionToken)) return null;
  const { data, error } = await createSupabasePublicClient().rpc("report_session_campaign", {
    p_token_hash: hashReportToken(token),
    p_session_hash: hashReportToken(sessionToken),
  });
  if (error) throw new Error("Could not check the report session.");
  const row = (Array.isArray(data) ? data[0] : null) as { campaign_id: string; client_name: string } | null;
  return row ? { campaignId: row.campaign_id, clientName: row.client_name } : null;
}

/** Time zone used for "Today" / "Last 7 days" on client reports. */
export const REPORT_TIME_ZONE = "Asia/Dhaka";

export interface ClientReport {
  clientName: string;
  campaign: {
    name: string; metaCampaignId: string; status: string; lastSyncedAt: string | null; lifetimeReach: number;
    startTime: string | null; endTime: string | null; lifetimeBudget: number | null; dailyBudget: number | null; currency: string;
  };
  daily: DailyInsight[];
  periodReach: Partial<Record<"today" | "last_7d" | "last_30d" | "lifetime", number>>;
  today: string;
}

const num = (v: unknown) => (typeof v === "number" ? v : Number(v ?? 0)) || 0;

/**
 * For /r/[token]/dashboard: the report for the ONE campaign this link points
 * to. The database checks the session, link and client on every call and
 * picks the campaign itself, so the browser can never ask for another one.
 * Returns null when access is not (or no longer) allowed.
 */
export async function getClientReport(token: string): Promise<ClientReport | null> {
  const sessionToken = (await cookies()).get(REPORT_COOKIE)?.value;
  if (!isWellFormedToken(token) || !sessionToken || !isWellFormedToken(sessionToken)) return null;
  const { data, error } = await createSupabasePublicClient().rpc("report_campaign_data", {
    p_token_hash: hashReportToken(token),
    p_session_hash: hashReportToken(sessionToken),
  });
  if (error) throw new Error("Could not load the report.");
  if (!data || typeof data !== "object") return null;
  const d = data as {
    client_name: string;
    campaign: { name: string; meta_campaign_id: string; status: string; effective_status: string; delivery_status?: string; lifetime_reach: number; last_synced_at: string | null;
      start_time?: string | null; end_time?: string | null; lifetime_budget?: number | string | null; daily_budget?: number | string | null; currency?: string;
    };
    daily: { date: string; spend_usd: number; impressions: number; reach: number; clicks: number; link_clicks: number; messages: number; engagement: number;
      results?: number | null; result_indicator?: string | null; purchases?: number; purchase_value?: number | string }[];
    period_reach: Record<string, { reach: number }>;
  };
  const periodReach: ClientReport["periodReach"] = {};
  for (const k of ["today", "last_7d", "last_30d", "lifetime"] as const) {
    if (d.period_reach?.[k]) periodReach[k] = num(d.period_reach[k].reach);
  }
  const known = (v?: string) => (v && v !== "UNKNOWN" ? v : null);
  const status = known(d.campaign.delivery_status) ?? known(d.campaign.effective_status) ?? d.campaign.status;
  return {
    clientName: d.client_name,
    campaign: {
      name: d.campaign.name,
      metaCampaignId: d.campaign.meta_campaign_id,
      status,
      lastSyncedAt: d.campaign.last_synced_at,
      lifetimeReach: num(d.campaign.lifetime_reach),
      startTime: d.campaign.start_time ?? null,
      endTime: d.campaign.end_time ?? null,
      lifetimeBudget: num(d.campaign.lifetime_budget) || null,
      dailyBudget: num(d.campaign.daily_budget) || null,
      currency: d.campaign.currency || "USD",
    },
    daily: (d.daily ?? []).map((r) => ({
      date: String(r.date).slice(0, 10),
      spendUsd: num(r.spend_usd),
      impressions: num(r.impressions),
      reach: num(r.reach),
      clicks: num(r.clicks),
      linkClicks: num(r.link_clicks),
      messages: num(r.messages),
      engagement: num(r.engagement),
      results: r.results === null || r.results === undefined ? null : num(r.results),
      resultIndicator: typeof r.result_indicator === "string" ? r.result_indicator : null,
      purchases: num(r.purchases),
      purchaseValue: num(r.purchase_value),
    })),
    periodReach,
    today: new Intl.DateTimeFormat("en-CA", { timeZone: REPORT_TIME_ZONE }).format(new Date()),
  };
}

/**
 * For the live report: asks the meta-sync function (on Supabase, where the
 * Meta token lives) to re-read this link's campaign from Meta right now.
 * Only the hashes of the link and session go along; the function re-checks
 * both in the database and picks the campaign itself. It refreshes a
 * campaign at most once every 45 seconds, however many reports are open.
 * Returns true when new numbers were saved.
 */
export async function refreshClientReport(token: string): Promise<boolean> {
  const sessionToken = (await cookies()).get(REPORT_COOKIE)?.value;
  if (!isWellFormedToken(token) || !sessionToken || !isWellFormedToken(sessionToken)) return false;
  const cfg = supabasePublicConfig();
  if (!cfg) return false;
  try {
    const res = await fetch(`${cfg.url.replace(/\/+$/, "")}/functions/v1/meta-sync`, {
      method: "POST",
      headers: { apikey: cfg.key, "Content-Type": "application/json", "x-report-refresh": "1" },
      body: JSON.stringify({ token_hash: hashReportToken(token), session_hash: hashReportToken(sessionToken) }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => ({}))) as { updated?: boolean };
    return res.ok && body.updated === true;
  } catch {
    return false;
  }
}
