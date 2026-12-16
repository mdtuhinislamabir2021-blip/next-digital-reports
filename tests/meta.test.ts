import { test } from "node:test";
import assert from "node:assert/strict";
import {
  actionValue, addDays, dailyInsightsUrl, isTokenError, MESSAGES_ACTION, parseDailyInsight, periodRanges,
  periodReachUrl, sameAdAccount, todayIn, hmacSha256Hex,
} from "../supabase/functions/_shared/meta.ts";

test("daily insight row is parsed from Meta's format", () => {
  const r = parseDailyInsight({
    date_start: "2026-12-10", date_stop: "2026-12-10", spend: "12.345", impressions: "1500", reach: "900",
    clicks: "40", inline_link_clicks: "22",
    actions: [
      { action_type: "link_click", value: "22" },
      { action_type: MESSAGES_ACTION, value: "7" },
      { action_type: "post_engagement", value: "61" },
    ],
  });
  assert.deepEqual(r, { date: "2026-12-10", spend: 12.35, impressions: 1500, reach: 900, clicks: 40, link_clicks: 22, messages: 7, engagement: 61 });
});

test("missing or bad values become zero, bad dates are dropped", () => {
  assert.deepEqual(parseDailyInsight({ date_start: "2026-12-11" }), { date: "2026-12-11", spend: 0, impressions: 0, reach: 0, clicks: 0, link_clicks: 0, messages: 0, engagement: 0 });
  assert.equal(parseDailyInsight({ date_start: "yesterday" }), null);
  assert.equal(actionValue("nope", MESSAGES_ACTION), 0);
  assert.equal(actionValue([{ action_type: MESSAGES_ACTION, value: "-3" }], MESSAGES_ACTION), 0);
});

test("periods match the report page (today inclusive)", () => {
  const p = periodRanges("2026-12-16");
  assert.deepEqual(p.today, { since: "2026-12-16", until: "2026-12-16" });
  assert.deepEqual(p.last_7d, { since: "2026-12-10", until: "2026-12-16" });
  assert.deepEqual(p.last_30d, { since: "2026-11-17", until: "2026-12-16" });
  assert.equal(p.lifetime, "maximum");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("URLs use v26.0, daily breakdown and never carry a token", () => {
  const u = new URL(dailyInsightsUrl("120210000000001", "2026-12-01", "2026-12-16"));
  assert.equal(u.pathname, "/v26.0/120210000000001/insights");
  assert.equal(u.searchParams.get("time_increment"), "1");
  assert.deepEqual(JSON.parse(u.searchParams.get("time_range")!), { since: "2026-12-01", until: "2026-12-16" });
  assert.equal(u.searchParams.get("access_token"), null);
  assert.equal(new URL(periodReachUrl("1234567", "maximum")).searchParams.get("date_preset"), "maximum");
});

test("ad account ownership check", () => {
  assert.equal(sameAdAccount("1029384756", "act_1029384756"), true);
  assert.equal(sameAdAccount("act_1029384756", "act_1029384756"), true);
  assert.equal(sameAdAccount("5647382910", "act_1029384756"), false);
  assert.equal(sameAdAccount(undefined, "act_1029384756"), false);
});

test("token errors are recognised", () => {
  assert.equal(isTokenError({ code: 190 }), true);
  assert.equal(isTokenError({ code: 100 }), false);
});

test("time zone today and HMAC proof", async () => {
  assert.equal(todayIn("Asia/Dhaka", new Date("2026-12-16T19:30:00Z")), "2026-12-17");
  assert.equal(await hmacSha256Hex("key", "The quick brown fox jumps over the lazy dog"), "f7bc83f430538424b13298e6aa6fb143ef4d59a14946175997479dbc2d1a3cd8");
});
