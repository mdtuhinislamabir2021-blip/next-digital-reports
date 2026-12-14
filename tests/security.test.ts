// Unit tests for report-link security helpers. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  generateReportToken, hashReportToken, isWellFormedToken, keyedHash, normaliseCampaignId, safeEqual, tokenHint,
} from "../src/lib/security/tokens.ts";
import { createReportSession, isLinkActive, readReportSession } from "../src/lib/security/reportSession.ts";

const SECRET = "test-secret-test-secret-test-secret-1234";

test("tokens are 256-bit, url-safe and unique", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const t = generateReportToken();
    assert.ok(isWellFormedToken(t), t);
    assert.equal(Buffer.from(t, "base64url").length, 32);
    seen.add(t);
  }
  assert.equal(seen.size, 1000);
});

test("only a 64-char sha256 hex hash is produced for storage", () => {
  const t = generateReportToken();
  const h = hashReportToken(t);
  assert.match(h, /^[0-9a-f]{64}$/);
  assert.equal(h, hashReportToken(t));
  assert.notEqual(h, hashReportToken(generateReportToken()));
  assert.ok(!h.includes(t));
  assert.equal(tokenHint(t).length, 6);
});

test("malformed tokens are rejected before any lookup", () => {
  for (const bad of ["", "short", "a".repeat(44), "a".repeat(42) + "/", null, 123, "../../etc/passwd"]) {
    assert.equal(isWellFormedToken(bad), false, String(bad));
  }
});

test("campaign IDs are normalised and validated", () => {
  assert.equal(normaliseCampaignId(" 1202 1000 0001 "), "120210000001");
  assert.equal(normaliseCampaignId("12021abc"), null);
  assert.equal(normaliseCampaignId("123"), null);
  assert.equal(normaliseCampaignId(42), null);
});

test("safeEqual and keyedHash", () => {
  assert.ok(safeEqual("120210000001", "120210000001"));
  assert.ok(!safeEqual("120210000001", "120210000002"));
  assert.ok(!safeEqual("1", "12"));
  assert.notEqual(keyedHash(SECRET, "1.2.3.4"), keyedHash("another-secret-another-secret-12345", "1.2.3.4"));
});

test("report session cookie round-trips and rejects tampering", () => {
  const now = Date.UTC(2026, 11, 14, 12);
  const { value, maxAgeSeconds } = createReportSession(SECRET, "link-1", "camp-1", now);
  assert.equal(maxAgeSeconds, 12 * 3600);
  assert.deepEqual(readReportSession(SECRET, value, now), { l: "link-1", c: "camp-1", e: now / 1000 + 12 * 3600 });

  const [data, mac] = value.split(".");
  const forged = Buffer.from(JSON.stringify({ l: "link-1", c: "camp-OTHER", e: now / 1000 + 9999 })).toString("base64url");
  assert.equal(readReportSession(SECRET, `${forged}.${mac}`, now), null, "changed payload");
  assert.equal(readReportSession(SECRET, `${data}.${mac.slice(0, -2)}xx`, now), null, "changed signature");
  assert.equal(readReportSession("wrong-secret-wrong-secret-wrong-secret", value, now), null, "other secret");
  assert.equal(readReportSession(SECRET, value, now + 13 * 3600_000), null, "expired");
  assert.equal(readReportSession(SECRET, undefined, now), null);
  assert.equal(readReportSession(SECRET, "garbage", now), null);
});

test("short session secrets are refused", () => {
  assert.throws(() => createReportSession("too-short", "l", "c"));
});

test("link activity: revoked, expired and paused clients are blocked", () => {
  const now = Date.UTC(2026, 11, 14);
  assert.ok(isLinkActive({ revoked_at: null, expires_at: null }, "active", now));
  assert.ok(isLinkActive({ revoked_at: null, expires_at: "2026-12-15T00:00:00Z" }, "active", now));
  assert.ok(!isLinkActive({ revoked_at: "2026-12-01T00:00:00Z", expires_at: null }, "active", now));
  assert.ok(!isLinkActive({ revoked_at: null, expires_at: "2026-12-13T00:00:00Z" }, "active", now));
  assert.ok(!isLinkActive({ revoked_at: null, expires_at: null }, "paused", now));
});
