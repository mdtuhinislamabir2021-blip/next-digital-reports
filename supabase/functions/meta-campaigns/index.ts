// meta-campaigns: lists the campaigns in one ad account, so an admin can pick
// a campaign by name instead of typing its ID.
//
// Only a signed-in admin may call it (their own login token). The Meta token
// stays here on the server; only campaign IDs, names, statuses and the
// Facebook Page each campaign advertises go back.
import { adminFromRequest, db, graphList, json, MetaError, GRAPH } from "../_shared/server.ts";
import { campaignPageId, DELIVERY_FIELDS, deliveryStatus, isTokenError, type DeliveryInput } from "../_shared/meta.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Status as Ads Manager's Delivery column shows it. Campaigns that are off,
// deleted or have nothing to deliver are left out.
const ORDER: Record<string, number> = { ACTIVE: 0, IN_REVIEW: 1, PROCESSING: 2, ERROR: 3, REJECTED: 4, COMPLETED: 5 };

/** Page names, when the Meta login allows reading the person's Pages. Never fails. */
async function pageNames(token: string): Promise<Map<string, string>> {
  const names = new Map<string, string>();
  try {
    const pages = await graphList<{ id: string; name?: string }>(`${GRAPH}/me/accounts?fields=id,name&limit=100`, token, 5);
    for (const p of pages) if (p.id && p.name) names.set(p.id, p.name.slice(0, 120));
  } catch { /* no Page permission: names stay unknown */ }
  return names;
}

type Row = { id: string; name?: string; stop_time?: string } & DeliveryInput;

// Paused, deleted and archived campaigns are skipped by Meta itself, and big
// pages mean fewer round trips. If Meta says the answer is too big, ask again
// in small pages without the filter.
const LISTED = ["ACTIVE", "PENDING_REVIEW", "IN_PROCESS", "PREAPPROVED", "PENDING_BILLING_INFO", "WITH_ISSUES", "DISAPPROVED"];
async function listCampaigns(account: string, token: string): Promise<Row[]> {
  const filter = encodeURIComponent(JSON.stringify([{ field: "effective_status", operator: "IN", value: LISTED }]));
  try {
    return await graphList<Row>(`${GRAPH}/${account}/campaigns?fields=id,name,${DELIVERY_FIELDS}&filtering=${filter}&limit=100`, token, 20);
  } catch (e) {
    if (e instanceof MetaError && isTokenError(e.meta)) throw e;
    console.warn("[meta-campaigns] fast list failed, retrying in small pages:", e instanceof Error ? e.message : e);
    return await graphList<Row>(`${GRAPH}/${account}/campaigns?fields=id,name,${DELIVERY_FIELDS}&limit=25`, token, 40);
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Not found" }, 404);
  const adminId = await adminFromRequest(req).catch(() => null);
  if (!adminId) return json({ error: "Not allowed" }, 401);

  const body = await req.json().catch(() => ({}));
  const adAccountId = typeof body?.adAccountId === "string" ? body.adAccountId : "";
  if (!UUID.test(adAccountId)) return json({ error: "Choose an ad account." }, 400);

  const sql = db();
  const [acct] = await sql`select meta_ad_account_id from public.meta_ad_accounts where id = ${adAccountId}`;
  if (!acct) return json({ error: "Ad account not found." }, 404);

  const [conn] = await sql`
    select c.id, s.decrypted_secret as token
      from public.meta_connections c
      join vault.decrypted_secrets s on s.id = c.vault_secret_id
     where c.status = 'active'
     order by c.created_at desc limit 1`;
  if (!conn) return json({ error: "Meta is not connected. Connect Facebook first." }, 409);
  const token = conn.token as string;

  try {
    const [rows, names] = await Promise.all([listCampaigns(acct.meta_ad_account_id as string, token), pageNames(token)]);
    const campaigns = rows
      .filter((r) => /^[0-9]{6,25}$/.test(r.id))
      .map((r) => {
        const pageId = campaignPageId(r);
        return {
          id: r.id,
          name: (r.name ?? "").slice(0, 300),
          status: deliveryStatus(r) as string,
          endsAt: r.stop_time ?? null,
          pageId,
          pageName: pageId ? names.get(pageId) ?? null : null,
        };
      })
      .filter((r) => r.status in ORDER)
      // Meta lists newest first; keep that order inside each status.
      .sort((a, b) => ORDER[a.status] - ORDER[b.status]);
    return json({ campaigns, pageNamesAvailable: names.size > 0 });
  } catch (e) {
    if (e instanceof MetaError && isTokenError(e.meta)) {
      await sql`update public.meta_connections set status = 'invalid', last_error = 'Meta login expired or was removed. Connect again.', last_checked_at = now() where id = ${conn.id}`;
      return json({ error: "Meta login expired. Connect Facebook again." }, 409);
    }
    console.error("[meta-campaigns]", acct.meta_ad_account_id, e instanceof Error ? e.message : e,
      e instanceof MetaError ? JSON.stringify(e.meta ?? {}) : "");
    return json({ error: "Could not load campaigns from Meta. Please try again." }, 502);
  }
});
