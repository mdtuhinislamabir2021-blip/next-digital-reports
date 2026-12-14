/**
 * Signed client-report session (stored in an HttpOnly cookie after the
 * client passes the campaign-ID check).
 *
 * Format: base64url(JSON payload) + "." + base64url(HMAC-SHA256)
 * The cookie only proves "this browser passed the check for link L and
 * campaign C until time E". Every page load still re-checks in the database
 * that the link is not revoked or expired, so revoking works immediately.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const REPORT_SESSION_HOURS = 12;

export interface ReportSessionPayload {
  /** report_links.id */
  l: string;
  /** campaigns.id */
  c: string;
  /** expiry, unix seconds */
  e: number;
}

function sign(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data, "utf8").digest("base64url");
}

export function assertSessionSecret(secret: string | undefined): asserts secret is string {
  if (!secret || secret.length < 32) {
    throw new Error("REPORT_SESSION_SECRET must be set on the server (at least 32 characters).");
  }
}

export function createReportSession(
  secret: string,
  linkId: string,
  campaignId: string,
  nowMs = Date.now(),
): { value: string; maxAgeSeconds: number } {
  assertSessionSecret(secret);
  const maxAgeSeconds = REPORT_SESSION_HOURS * 3600;
  const payload: ReportSessionPayload = { l: linkId, c: campaignId, e: Math.floor(nowMs / 1000) + maxAgeSeconds };
  const data = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return { value: `${data}.${sign(secret, data)}`, maxAgeSeconds };
}

export function readReportSession(
  secret: string,
  value: string | undefined,
  nowMs = Date.now(),
): ReportSessionPayload | null {
  assertSessionSecret(secret);
  if (!value || value.length > 1024) return null;
  const dot = value.indexOf(".");
  if (dot <= 0) return null;
  const data = value.slice(0, dot);
  const mac = value.slice(dot + 1);
  const expected = Buffer.from(sign(secret, data));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const p = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as ReportSessionPayload;
    if (typeof p.l !== "string" || typeof p.c !== "string" || typeof p.e !== "number") return null;
    if (p.e * 1000 <= nowMs) return null;
    return p;
  } catch {
    return null;
  }
}

/** Is a report link usable right now? (shared by the gate and the dashboard) */
export function isLinkActive(
  link: { revoked_at: string | null; expires_at: string | null },
  clientStatus: string,
  nowMs = Date.now(),
): boolean {
  if (link.revoked_at) return false;
  if (link.expires_at && new Date(link.expires_at).getTime() <= nowMs) return false;
  return clientStatus === "active";
}
