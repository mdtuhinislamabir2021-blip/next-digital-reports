// meta-campaigns: lists the campaigns in one ad account, so an admin can pick
// a campaign by name instead of typing its ID.
//
// Only a signed-in admin may call it (their own login token). The Meta token
// stays here on the server; only campaign IDs, names and statuses go back.
import { adminFromRequest, db, graphList, json, MetaError, GRAPH } from "../_shared/server.ts";
import { isTokenError } from "../_shared/meta.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Only campaigns that are running or about to run are offered.
const LIVE = ["ACTIVE", "PENDING_REVIEW", "IN_PROCESS", "PREAPPROVED", "WITH_ISSUES"];
const ORDER: Record<string, number> = { ACTIVE: 0, PENDING_REVIEW: 1, IN_PROCESS: 2, PREAPPROVED: 2, WITH_ISSUES: 3 };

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

  try {
    const rows = await graphList<{ id: string; name?: string; effective_status?: string; objective?: string }>(
      `${GRAPH}/${acct.meta_ad_account_id}/campaigns?fields=id,name,effective_status,objective&limit=200`,
      conn.token as string, 10);
    const campaigns = rows
      .filter((r) => /^[0-9]{6,25}$/.test(r.id) && LIVE.includes(r.effective_status ?? ""))
      .map((r) => ({ id: r.id, name: (r.name ?? "").slice(0, 300), status: r.effective_status ?? "UNKNOWN" }))
      .sort((a, b) => (ORDER[a.status] ?? 4) - (ORDER[b.status] ?? 4) || a.name.localeCompare(b.name));
    return json({ campaigns });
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
