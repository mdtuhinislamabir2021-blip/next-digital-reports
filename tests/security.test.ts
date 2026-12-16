// Unit tests for report-link security helpers. Run: npm test
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  generateReportToken, hashReportToken, isWellFormedToken, keyedHash, normaliseCampaignId, safeEqual, tokenHint,
} from "../src/lib/security/tokens.ts";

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
