/**
 * Report link tokens.
 *
 * - A token is 32 random bytes (256 bits) from the OS crypto source,
 *   written as base64url (43 characters), e.g. /r/<token>.
 * - The database stores ONLY sha256(token) as 64 hex characters, so a
 *   database leak does not reveal working links.
 * - Pure Node crypto, no framework imports, so it can be unit-tested.
 */
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const TOKEN_BYTES = 32;
const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;

export function generateReportToken(): string {
  // Chat apps (WhatsApp, Messenger) often cut a "-" or "_" off the start or
  // end of a pasted link, so a token always starts and ends with a letter or digit.
  for (;;) {
    const t = randomBytes(TOKEN_BYTES).toString("base64url");
    if (/^[A-Za-z0-9].*[A-Za-z0-9]$/.test(t)) return t;
  }
}

/** Cheap shape check before any database work. */
export function isWellFormedToken(token: unknown): token is string {
  return typeof token === "string" && TOKEN_RE.test(token);
}

export function hashReportToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** First characters of the token, shown in the admin list to recognise a link. */
export function tokenHint(token: string): string {
  return token.slice(0, 6);
}

/** Constant-time string comparison (hashes first so lengths always match). */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a, "utf8").digest();
  const hb = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(ha, hb);
}

/** Keyed hash for values we must not store in plain form (e.g. IP addresses). */
export function keyedHash(secret: string, value: string): string {
  return createHmac("sha256", secret).update(value, "utf8").digest("hex");
}

/** Facebook campaign IDs are digits only. Strips spaces people paste in. */
export function normaliseCampaignId(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const v = input.replace(/\s+/g, "");
  return /^[0-9]{6,25}$/.test(v) ? v : null;
}
