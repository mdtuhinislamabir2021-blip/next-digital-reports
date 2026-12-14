import "server-only";
import { cookies } from "next/headers";
import { createSupabaseSecretClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  createReportSession,
  isLinkActive,
  readReportSession,
} from "@/lib/security/reportSession";
import {
  generateReportToken,
  hashReportToken,
  isWellFormedToken,
  keyedHash,
  normaliseCampaignId,
  safeEqual,
  tokenHint,
} from "@/lib/security/tokens";

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */
export const RATE_WINDOW_MINUTES = 15;
export const MAX_FAILS_PER_LINK_AND_IP = 5;
export const MAX_FAILS_PER_IP = 20;
export const REPORT_COOKIE = "nd_report";

/**
 * Secret for signing client report cookies and hashing visitor IPs.
 * Uses REPORT_SESSION_SECRET when set. Otherwise it is derived from the
 * Supabase secret key (high-entropy and server-only), so a deploy that only
 * has the Supabase integration's variables still works securely.
 */
function sessionSecret(): string {
  const s = process.env.REPORT_SESSION_SECRET;
  if (s) {
    if (s.length < 32) throw new Error("REPORT_SESSION_SECRET must be at least 32 characters.");
    return s;
  }
  const base = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base) throw new Error("Set REPORT_SESSION_SECRET or the Supabase secret key on the server.");
  return keyedHash(base, "next-digital/report-session/v1");
}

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
    throw new Error("Expiry date must be in the future.");
  }
  const { data, error } = await supabase
    .from("report_links")
    .insert({
      campaign_id: input.campaignId,
      token_hash: hashReportToken(token),
      token_hint: tokenHint(token),
      label: input.label.trim().slice(0, 120) || "Client report",
      expires_at: expires?.toISOString() ?? null,
      created_by: input.adminId,
    })
    .select("id")
    .single();
  if (error || !data) throw new Error("Could not create the report link.");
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
  if (error) throw new Error("Could not revoke the report link.");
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
  if (error) throw new Error("Could not update the expiry date.");
  await supabase.from("audit_log").insert({
    admin_id: adminId,
    action: "report_link.set_expiry",
    target_type: "report_link",
    target_id: linkId,
    details: { expires_at: expiresAt },
  });
}

/* ------------------------------------------------------------------ *
 * Client side (no login; uses the secret key AFTER verifying the token)
 * ------------------------------------------------------------------ */

interface LinkRow {
  id: string;
  expires_at: string | null;
  revoked_at: string | null;
  campaign: {
    id: string;
    meta_campaign_id: string;
    client: { id: string; name: string; status: string };
  };
}

/** Looks a link up by its token's hash. Returns null if unknown. */
async function findLinkByToken(token: string): Promise<LinkRow | null> {
  if (!isWellFormedToken(token)) return null;
  const db = createSupabaseSecretClient();
  const { data } = await db
    .from("report_links")
    .select("id, expires_at, revoked_at, campaign:campaigns!inner(id, meta_campaign_id, client:clients!inner(id, name, status))")
    .eq("token_hash", hashReportToken(token))
    .maybeSingle();
  return (data as unknown as LinkRow) ?? null;
}

export type GateInfo =
  | { state: "active"; clientName: string }
  | { state: "inactive" };

/**
 * For the /r/[token] page: is this link usable? Reveals only the client's
 * display name, never campaign data or the campaign ID.
 */
export async function getReportGate(token: string): Promise<GateInfo> {
  const link = await findLinkByToken(token);
  if (!link || !isLinkActive(link, link.campaign.client.status)) return { state: "inactive" };
  return { state: "active", clientName: link.campaign.client.name };
}

export type VerifyResult =
  | { ok: true }
  | { ok: false; reason: "invalid" | "rate_limited" };

/**
 * The campaign-ID check. All failures look the same to the visitor.
 * Rate limits: 5 wrong tries per link+IP and 20 per IP, per 15 minutes.
 */
export async function verifyReportAccess(token: string, campaignIdInput: unknown, ip: string): Promise<VerifyResult> {
  const secret = sessionSecret();
  const db = createSupabaseSecretClient();
  const tokenHash = isWellFormedToken(token) ? hashReportToken(token) : hashReportToken("malformed");
  const ipHash = keyedHash(secret, ip || "unknown");
  const since = new Date(Date.now() - RATE_WINDOW_MINUTES * 60_000).toISOString();

  const [perLink, perIp] = await Promise.all([
    db.from("report_access_attempts").select("id", { count: "exact", head: true })
      .eq("token_hash", tokenHash).eq("ip_hash", ipHash).eq("success", false).gte("created_at", since),
    db.from("report_access_attempts").select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash).eq("success", false).gte("created_at", since),
  ]);
  if (perLink.error || perIp.error) throw new Error("Rate limit check failed.");
  if ((perLink.count ?? 0) >= MAX_FAILS_PER_LINK_AND_IP || (perIp.count ?? 0) >= MAX_FAILS_PER_IP) {
    return { ok: false, reason: "rate_limited" };
  }

  const link = await findLinkByToken(token);
  const entered = normaliseCampaignId(campaignIdInput);
  const success =
    !!link &&
    isLinkActive(link, link.campaign.client.status) &&
    entered !== null &&
    safeEqual(entered, link.campaign.meta_campaign_id);

  await db.from("report_access_attempts").insert({ token_hash: tokenHash, ip_hash: ipHash, success });
  if (!success || !link) return { ok: false, reason: "invalid" };

  const session = createReportSession(secret, link.id, link.campaign.id);
  (await cookies()).set(REPORT_COOKIE, session.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: `/r/${token}`,
    maxAge: session.maxAgeSeconds,
  });
  await db.rpc("record_report_view", { p_link_id: link.id });
  return { ok: true };
}

/**
 * For /r/[token]/dashboard: which campaign may this browser see?
 * Re-checks the database every time, so revoking or expiring a link, or
 * pausing the client, takes effect immediately. The campaign ID always
 * comes from the database, never from the browser.
 */
export async function getVerifiedCampaign(token: string): Promise<{ campaignId: string; clientName: string } | null> {
  const payload = readReportSession(sessionSecret(), (await cookies()).get(REPORT_COOKIE)?.value);
  if (!payload) return null;
  const link = await findLinkByToken(token);
  if (!link || link.id !== payload.l || link.campaign.id !== payload.c) return null;
  if (!isLinkActive(link, link.campaign.client.status)) return null;
  return { campaignId: link.campaign.id, clientName: link.campaign.client.name };
}
