import { test } from "node:test";
import assert from "node:assert/strict";
import {
  actionValue, addDays, campaignPageId, dailyInsightsUrl, deliveryStatus, isTokenError, MESSAGES_ACTION, parseDailyInsight, periodRanges,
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

test("delivery status matches Ads Manager's Delivery column", () => {
  const now = Date.parse("2026-12-17T06:00:00Z");
  const past = "2026-12-10T00:00:00+0600", future = "2027-01-10T00:00:00+0600";
  const ads = (...s: string[]) => ({ data: s.map((effective_status) => ({ effective_status })) });
  const sets = (...e: (string | undefined)[]) => ({ data: e.map((end_time) => ({ effective_status: "ACTIVE", end_time })) });
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: sets(future), ads: ads("ACTIVE", "PAUSED") }, now), "ACTIVE");
  const one = sets(future);
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one, ads: ads("PENDING_REVIEW") }, now), "IN_REVIEW");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one, ads: ads("IN_PROCESS", "PAUSED") }, now), "PROCESSING");
  assert.equal(deliveryStatus({ effective_status: "IN_PROCESS" }, now), "PROCESSING");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one, ads: ads("DISAPPROVED") }, now), "REJECTED");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one, ads: ads("WITH_ISSUES") }, now), "ERROR");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", stop_time: past, ads: ads("ACTIVE") }, now), "COMPLETED");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", lifetime_budget: "4000", budget_remaining: "0", adsets: one, ads: ads("ACTIVE") }, now), "COMPLETED");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", lifetime_budget: "4000", budget_remaining: "900", adsets: one, ads: ads("ACTIVE") }, now), "ACTIVE");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", budget_remaining: "0", adsets: one, ads: ads("ACTIVE") }, now), "ACTIVE");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE" }, now), "OFF");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one }, now), "OFF");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: sets(past, past), ads: ads("ACTIVE") }, now), "COMPLETED");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: sets(past, undefined), ads: ads("ACTIVE") }, now), "ACTIVE");
  assert.equal(deliveryStatus({ effective_status: "PAUSED" }, now), "OFF");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one, ads: ads("PAUSED", "ADSET_PAUSED") }, now), "OFF");
  assert.equal(deliveryStatus({ effective_status: "ACTIVE", adsets: one, ads: ads("ACTIVE", "PENDING_REVIEW") }, now), "ACTIVE");
});

test("campaign page comes from the ad set, else the ad creative", () => {
  assert.equal(campaignPageId({ adsets: { data: [{ promoted_object: { page_id: "349312924922431" } }] } }), "349312924922431");
  assert.equal(campaignPageId({ adsets: { data: [{}] }, ads: { data: [{ creative: { actor_id: "203983043143869" } }] } }), "203983043143869");
  assert.equal(campaignPageId({ ads: { data: [{ creative: { actor_id: "bad id" } }] } }), null);
});
