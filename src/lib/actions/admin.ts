"use server";

/**
 * Admin Server Actions. Every action:
 *  1. checks the caller is an admin on the server (requireAdmin),
 *  2. validates every field (never trusts the browser),
 *  3. writes AS that admin, so database security rules (RLS) apply too,
 *  4. records what happened in the audit log.
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { requireAdmin } from "@/lib/auth/admin";
import { createReportLink, revokeReportLink } from "@/lib/reportLinks";
import { normaliseCampaignId } from "@/lib/security/tokens";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ActionResult<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

async function admin() {
  const a = await requireAdmin();
  if (!a) throw new Error("Supabase is not configured.");
  return a;
}

function dbError(error: { code?: string; message: string }, duplicate: string): ActionResult<never> {
  if (error.code === "23505") return { ok: false, error: duplicate };
  if (error.code === "23503") return { ok: false, error: "This item is still in use, or something it points to no longer exists." };
  if (error.code === "23514") return { ok: false, error: "Some values are not in the right format." };
  console.error("[admin action]", error.code, error.message);
  return { ok: false, error: "Could not save. Please try again." };
}

async function audit(adminId: string, action: string, targetType: string, targetId: string | null, details: Record<string, unknown> = {}) {
  const db = await createSupabaseServerClient();
  await db.from("audit_log").insert({ admin_id: adminId, action, target_type: targetType, target_id: targetId, details });
}

function done<T>(data?: T): ActionResult<T> {
  revalidatePath("/admin", "layout");
  return { ok: true, data };
}

/* ----------------------------- Clients ----------------------------- */

export async function saveClient(input: {
  id?: string;
  name: string;
  company: string;
  contactEmail: string;
  status: string;
}): Promise<ActionResult> {
  const me = await admin();
  const name = str(input.name, 120);
  const company = str(input.company, 160);
  const email = str(input.contactEmail, 254).toLowerCase();
  const status = input.status === "paused" ? "paused" : "active";
  if (!name) return { ok: false, error: "Client name is required." };
  if (email && !EMAIL.test(email)) return { ok: false, error: "Contact email doesn't look right." };
  if (input.id && !UUID.test(input.id)) return { ok: false, error: "Unknown client." };

  const db = await createSupabaseServerClient();
  const row = { name, company, contact_email: email || null, status };
  if (input.id) {
    const { error } = await db.from("clients").update(row).eq("id", input.id);
    if (error) return dbError(error, "Could not update the client.");
    await audit(me.id, "client.update", "client", input.id, { status });
  } else {
    const { data, error } = await db.from("clients").insert(row).select("id").single();
    if (error) return dbError(error, "Could not add the client.");
    await audit(me.id, "client.create", "client", data.id);
  }
  return done();
}

/* ---------------------------- Ad accounts --------------------------- */

export async function addAdAccount(input: { metaAdAccountId: string; name: string; currency: string }): Promise<ActionResult> {
  const me = await admin();
  let id = str(input.metaAdAccountId, 40).replace(/\s+/g, "");
  if (/^[0-9]+$/.test(id)) id = `act_${id}`;
  if (!/^act_[0-9]{5,25}$/.test(id)) return { ok: false, error: "Ad account ID should look like act_1234567890 (or just the numbers)." };
  const currency = str(input.currency, 3).toUpperCase() || "USD";
  if (!/^[A-Z]{3}$/.test(currency)) return { ok: false, error: "Currency should be 3 letters, like USD." };

  const db = await createSupabaseServerClient();
  const { data, error } = await db
    .from("meta_ad_accounts")
    .insert({ meta_ad_account_id: id, name: str(input.name, 120), currency, status: "unknown" })
    .select("id")
    .single();
  if (error) return dbError(error, "This ad account is already added.");
  await audit(me.id, "ad_account.create", "ad_account", data.id, { meta_ad_account_id: id });
  return done();
}

/* ----------------------------- Campaigns ---------------------------- */

export async function saveCampaign(input: {
  id?: string;
  /** A client's id, or "new" to create the client from newClientName. */
  clientId: string;
  newClientName?: string;
  /** Facebook Page the campaign advertises (links it to the client). */
  pageId?: string;
  adAccountId: string;
  metaCampaignId: string;
  name: string;
}): Promise<ActionResult> {
  const me = await admin();
  const isNew = !input.id && input.clientId === "new";
  if (!isNew && !UUID.test(input.clientId)) return { ok: false, error: "Choose a client." };
  if (!UUID.test(input.adAccountId)) return { ok: false, error: "Choose an ad account." };
  const metaId = normaliseCampaignId(input.metaCampaignId);
  if (!metaId) return { ok: false, error: "Campaign ID should be 6 to 25 digits (find it in Ads Manager, ID column)." };
  const name = str(input.name, 200);
  const pageId = /^[0-9]{5,25}$/.test(str(input.pageId, 25)) ? str(input.pageId, 25) : null;
  const newClientName = str(input.newClientName, 120);
  if (isNew && !newClientName) return { ok: false, error: "Type a name for the new client." };

  const db = await createSupabaseServerClient();
  if (isNew) {
    const { data: created, error } = await db
      .from("clients")
      .insert({ name: newClientName, company: "", status: "active", meta_page_id: pageId })
      .select("id")
      .single();
    if (error) return dbError(error, "A client is already linked to this Facebook Page. Choose it from the list.");
    await audit(me.id, "client.create", "client", created.id, { meta_page_id: pageId });
    input = { ...input, clientId: created.id as string };
  } else if (!input.id && pageId) {
    // Remember the Page on a client that has none yet, so it is picked by itself next time.
    await db.from("clients").update({ meta_page_id: pageId }).eq("id", input.clientId).is("meta_page_id", null);
  }
  if (input.id) {
    if (!UUID.test(input.id)) return { ok: false, error: "Unknown campaign." };
    // The Meta campaign ID itself never changes; add a new campaign instead.
    const { error } = await db
      .from("campaigns")
      .update({ client_id: input.clientId, ad_account_id: input.adAccountId, name })
      .eq("id", input.id);
    if (error) return dbError(error, "Could not update the campaign.");
    await audit(me.id, "campaign.update", "campaign", input.id, { client_id: input.clientId });
  } else {
    const { data, error } = await db
      .from("campaigns")
      .insert({ client_id: input.clientId, ad_account_id: input.adAccountId, meta_campaign_id: metaId, name })
      .select("id")
      .single();
    if (error) return dbError(error, "This campaign ID is already added.");
    await audit(me.id, "campaign.create", "campaign", data.id, { meta_campaign_id: metaId, client_id: input.clientId });
  }
  return done();
}

/**
 * Removes a campaign from the platform (not from Meta). Its stored results and
 * every report link for it go too, so old client links stop working.
 */
export async function deleteCampaign(id: string): Promise<ActionResult> {
  const me = await admin();
  if (!UUID.test(id)) return { ok: false, error: "Unknown campaign." };
  const db = await createSupabaseServerClient();
  const { data, error } = await db.from("campaigns").delete().eq("id", id).select("meta_campaign_id, client_id");
  if (error) return dbError(error, "Could not remove the campaign.");
  if (!data || data.length === 0) return { ok: false, error: "Campaign not found." };
  await audit(me.id, "campaign.delete", "campaign", id, { meta_campaign_id: data[0].meta_campaign_id, client_id: data[0].client_id });
  return done();
}

/* --------------------------- Report links --------------------------- */

async function appUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured && /^https?:\/\//.test(configured)) return configured.replace(/\/+$/, "");
  // On Vercel production, always use the public site address, never a
  // deployment URL (those ask visitors to log in to Vercel).
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (process.env.VERCEL_ENV === "production" && prod) return `https://${prod.replace(/\/+$/, "")}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/** Returns the full link ONCE. Only its hash is stored. */
export async function generateReportLink(input: {
  campaignId: string;
  label: string;
  expiresAt: string | null;
}): Promise<ActionResult<{ url: string; metaCampaignId: string }>> {
  const me = await admin();
  if (!UUID.test(input.campaignId)) return { ok: false, error: "Choose a campaign." };
  if (input.expiresAt) {
    const t = new Date(input.expiresAt).getTime();
    if (Number.isNaN(t) || t <= Date.now()) return { ok: false, error: "Expiry date must be in the future." };
  }
  const db = await createSupabaseServerClient();
  const { data: campaign } = await db.from("campaigns").select("id, meta_campaign_id").eq("id", input.campaignId).maybeSingle();
  if (!campaign) return { ok: false, error: "Campaign not found." };
  try {
    const { token } = await createReportLink({
      adminId: me.id,
      campaignId: campaign.id,
      label: str(input.label, 120),
      expiresAt: input.expiresAt,
    });
    return done({ url: `${await appUrl()}/r/${token}`, metaCampaignId: campaign.meta_campaign_id as string });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not create the link." };
  }
}

export async function revokeLink(linkId: string): Promise<ActionResult> {
  const me = await admin();
  if (!UUID.test(linkId)) return { ok: false, error: "Unknown link." };
  try {
    await revokeReportLink(me.id, linkId);
  } catch {
    return { ok: false, error: "Could not revoke the link." };
  }
  return done();
}
