// meta-sync: pulls campaign results from Meta into the database.
//
// Who may call it:
//  * the hourly scheduler (pg_cron), with the x-cron-secret header that the
//    database generated and keeps in Vault, or
//  * a signed-in admin ("Sync now"), with their own login token.
// Anyone else gets 401.
//
// For each campaign on file it checks, on the server, that the campaign
// really belongs to the ad account it is filed under, then saves one row per
// day plus Meta's own reach for Today / Last 7 / Last 30 days / Lifetime.
import {
  adminFromRequest, db, graphGet, graphList, json, MetaError, timingSafeEqual, GRAPH,
} from "../_shared/server.ts";
import {
  addDays, campaignSchedule, dailyInsightsUrl, DELIVERY_FIELDS, deliveryStatus, isTokenError, parseDailyInsight, parseResults, periodRanges, periodReachUrl,
  REPORT_TIME_ZONE, RESULT_FIELDS, sameAdAccount, todayIn, type DailyRow, type DeliveryInput,
} from "../_shared/meta.ts";

const MAX_CAMPAIGNS = 200;

async function authorise(req: Request): Promise<{ trigger: "cron" | "manual"; adminId: string | null } | null> {
  const cron = req.headers.get("x-cron-secret");
  if (cron) {
    const rows = await db()`select decrypted_secret from vault.decrypted_secrets where name = 'meta_cron_secret'`;
    const secret = rows[0]?.decrypted_secret as string | undefined;
    return secret && timingSafeEqual(cron, secret) ? { trigger: "cron", adminId: null } : null;
  }
  const adminId = await adminFromRequest(req);
  return adminId ? { trigger: "manual", adminId } : null;
}

type CampaignRow = { id: string; meta_campaign_id: string; meta_ad_account_id: string; timezone_name: string; currency: string; has_rows: boolean };

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Not found" }, 404);
  const who = await authorise(req).catch(() => null);
  if (!who) return json({ error: "Not allowed" }, 401);
  const sql = db();

  const [conn] = await sql`
    select c.id, s.decrypted_secret as token
      from public.meta_connections c
      join vault.decrypted_secrets s on s.id = c.vault_secret_id
     where c.status = 'active'
     order by c.created_at desc limit 1`;
  if (!conn) {
    if (who.trigger === "cron") return json({ ok: true, skipped: "not connected" });
    await sql`insert into public.sync_runs (trigger, status, finished_at, error) values ('manual', 'failed', now(), 'Meta is not connected')`;
    return json({ ok: false, error: "Meta is not connected" }, 409);
  }
  const token = conn.token as string;

  const [run] = await sql`insert into public.sync_runs (trigger) values (${who.trigger}) returning id`;
  const campaigns = (await sql`
    select c.id, c.meta_campaign_id, a.meta_ad_account_id, a.timezone_name, a.currency,
           exists (select 1 from public.campaign_insights_daily d where d.campaign_id = c.id) as has_rows
      from public.campaigns c
      join public.meta_ad_accounts a on a.id = c.ad_account_id
     order by c.last_synced_at nulls first
     limit ${MAX_CAMPAIGNS}`) as unknown as CampaignRow[];

  let synced = 0;
  const errors: string[] = [];
  let tokenBroken = false;

  for (const c of campaigns) {
    try {
      const info = await graphGet<{
        name?: string; objective?: string; status?: string; account_id?: string;
      } & DeliveryInput>(`${GRAPH}/${c.meta_campaign_id}?fields=name,objective,status,account_id,${DELIVERY_FIELDS}`, token);

      // Server-side ownership check: the campaign must be in the ad account
      // it is filed under. Otherwise nothing is saved for it.
      if (!sameAdAccount(info.account_id, c.meta_ad_account_id)) {
        throw new Error(`Campaign is not in ad account ${c.meta_ad_account_id}`);
      }

      const today = todayIn(c.timezone_name || REPORT_TIME_ZONE);
      const start = info.start_time ? info.start_time.slice(0, 10) : addDays(today, -400);
      const earliest = c.has_rows ? addDays(today, -35) : addDays(today, -400);
      const since = start > earliest ? start : earliest;

      const rows = (await graphList<Record<string, unknown>>(dailyInsightsUrl(c.meta_campaign_id, since, today), token))
        .map(parseDailyInsight).filter((r): r is DailyRow => r !== null);

      // Ads Manager's own "Results" per day. Optional: if Meta refuses the
      // field, the rest of the sync still saves and results stay empty.
      const results = new Map<string, { value: number; indicator: string | null }>();
      let resultsOk = false;
      try {
        const rr = await graphList<Record<string, unknown>>(dailyInsightsUrl(c.meta_campaign_id, since, today, RESULT_FIELDS), token);
        for (const r of rr) {
          const date = String(r.date_start ?? "");
          const parsed = parseResults(r.results);
          if (/^\d{4}-\d{2}-\d{2}$/.test(date) && parsed) results.set(date, parsed);
        }
        resultsOk = true;
      } catch (e) {
        if (e instanceof MetaError && isTokenError(e.meta)) throw e;
      }

      const ranges = periodRanges(today);
      const reach: { period: string; reach: number; frequency: number }[] = [];
      for (const [period, range] of Object.entries(ranges)) {
        const r = await graphGet<{ data?: { reach?: string; frequency?: string }[] }>(periodReachUrl(c.meta_campaign_id, range), token);
        const row = r.data?.[0];
        reach.push({ period, reach: Math.max(0, Math.round(Number(row?.reach ?? 0)) || 0), frequency: Number(row?.frequency ?? 0) || 0 });
      }

      await sql.begin(async (tx) => {
        for (const d of rows) {
          await tx`
            insert into public.campaign_insights_daily
              (campaign_id, date, spend_usd, impressions, reach, clicks, link_clicks, messages, engagement,
               purchases, purchase_value, results, result_indicator)
            values (${c.id}, ${d.date}, ${d.spend}, ${d.impressions}, ${d.reach}, ${d.clicks}, ${d.link_clicks}, ${d.messages}, ${d.engagement},
               ${d.purchases}, ${d.purchase_value}, ${resultsOk ? (results.get(d.date)?.value ?? 0) : null}, ${results.get(d.date)?.indicator ?? null})
            on conflict (campaign_id, date) do update set
              spend_usd = excluded.spend_usd, impressions = excluded.impressions, reach = excluded.reach,
              clicks = excluded.clicks, link_clicks = excluded.link_clicks, messages = excluded.messages,
              engagement = excluded.engagement, purchases = excluded.purchases, purchase_value = excluded.purchase_value,
              results = excluded.results, result_indicator = excluded.result_indicator`;
        }
        for (const p of reach) {
          await tx`
            insert into public.campaign_period_stats (campaign_id, period, reach, frequency, synced_at)
            values (${c.id}, ${p.period}, ${p.reach}, ${p.frequency}, now())
            on conflict (campaign_id, period) do update set
              reach = excluded.reach, frequency = excluded.frequency, synced_at = now()`;
        }
        const plan = campaignSchedule(info, c.currency || "USD");
        const lifetime = reach.find((p) => p.period === "lifetime")?.reach ?? 0;
        await tx`
          update public.campaigns set
            name = ${(info.name ?? "").slice(0, 300)},
            objective = ${(info.objective ?? "").slice(0, 80)},
            status = ${(info.status ?? "UNKNOWN").slice(0, 40)},
            effective_status = ${(info.effective_status ?? "UNKNOWN").slice(0, 40)},
            delivery_status = ${deliveryStatus(info)},
            lifetime_reach = ${lifetime},
            start_time = ${plan.start},
            end_time = ${plan.end},
            lifetime_budget = ${plan.lifetimeBudget},
            daily_budget = ${plan.dailyBudget},
            last_synced_at = now(),
            last_sync_error = null
          where id = ${c.id}`;
      });
      synced++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      errors.push(`${c.meta_campaign_id}: ${msg}`.slice(0, 300));
      await sql`update public.campaigns set last_sync_error = ${msg.slice(0, 300)} where id = ${c.id}`;
      if (e instanceof MetaError && isTokenError(e.meta)) { tokenBroken = true; break; }
    }
  }

  if (tokenBroken) {
    await sql`update public.meta_connections set status = 'invalid', last_error = 'Meta login expired or was removed. Connect again.', last_checked_at = now() where id = ${conn.id}`;
  } else {
    await sql`update public.meta_connections set last_checked_at = now(), last_error = null where id = ${conn.id}`;
  }

  const status = errors.length === 0 ? "success" : synced > 0 ? "partial" : "failed";
  await sql`
    update public.sync_runs set finished_at = now(), status = ${status}, campaigns_synced = ${synced},
           error = ${errors.length ? errors.slice(0, 5).join(" | ") : null}
     where id = ${run.id}`;
  if (who.adminId) {
    await sql`insert into public.audit_log (admin_id, action, target_type, target_id, details)
              values (${who.adminId}, 'meta.sync', 'sync_run', ${run.id}, ${sql.json({ status, synced })})`;
  }

  return json({ ok: status !== "failed", status, synced, total: campaigns.length, errors: errors.slice(0, 5) });
});
