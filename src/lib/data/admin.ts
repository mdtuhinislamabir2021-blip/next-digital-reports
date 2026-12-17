import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Admin data access. Every query runs AS the signed-in admin, so Row Level
 * Security applies (non-admins get nothing). Call requireAdmin() first.
 */

export interface ClientRow {
  id: string;
  name: string;
  company: string;
  contactEmail: string | null;
  status: "active" | "paused";
  /** Facebook Page this client advertises, if linked. */
  metaPageId: string | null;
  createdAt: string;
  campaignCount: number;
  activeLinkCount: number;
}

export interface AdAccountRow {
  id: string;
  metaAdAccountId: string;
  name: string;
  currency: string;
  /** "active" = Meta says the ad account can run ads. */
  status: string;
  timezoneName: string | null;
  lastSeenAt: string | null;
  campaignCount: number;
}

export interface CampaignRow {
  id: string;
  metaCampaignId: string;
  name: string;
  status: string;
  effectiveStatus: string;
  lastSyncedAt: string | null;
  lastSyncError: string | null;
  clientId: string;
  clientName: string;
  adAccountId: string;
  adAccountLabel: string;
}

export interface ReportLinkRow {
  id: string;
  tokenHint: string;
  label: string;
  createdAt: string;
  expiresAt: string | null;
  revokedAt: string | null;
  viewCount: number;
  lastViewedAt: string | null;
  campaignId: string;
  campaignName: string;
  metaCampaignId: string;
  clientName: string;
  clientStatus: string;
}

export interface SyncRunRow {
  id: string;
  trigger: string;
  startedAt: string;
  finishedAt: string | null;
  status: string;
  campaignsSynced: number;
  error: string | null;
}

function linkIsActive(l: { revoked_at: string | null; expires_at: string | null }, now = Date.now()) {
  return !l.revoked_at && (!l.expires_at || new Date(l.expires_at).getTime() > now);
}

function fail(what: string, error: { message: string } | null): never {
  console.error(`[admin data] ${what}:`, error?.message);
  throw new Error(`Could not load ${what}.`);
}

type Raw = Record<string, unknown>;
const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export async function listClients(): Promise<ClientRow[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db
    .from("clients")
    .select("id, name, company, contact_email, status, meta_page_id, created_at, campaigns(id, report_links(revoked_at, expires_at))")
    .order("created_at", { ascending: false });
  if (error || !data) fail("clients", error);
  return data.map((c: Raw) => {
    const campaigns = (c.campaigns as { report_links: { revoked_at: string | null; expires_at: string | null }[] }[]) ?? [];
    return {
      id: c.id as string,
      name: c.name as string,
      company: c.company as string,
      contactEmail: (c.contact_email as string | null) ?? null,
      status: c.status as ClientRow["status"],
      metaPageId: (c.meta_page_id as string | null) ?? null,
      createdAt: c.created_at as string,
      campaignCount: campaigns.length,
      activeLinkCount: campaigns.reduce((a, cp) => a + cp.report_links.filter((l) => linkIsActive(l)).length, 0),
    };
  });
}

export async function listAdAccounts(): Promise<AdAccountRow[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db
    .from("meta_ad_accounts")
    .select("id, meta_ad_account_id, name, currency, status, timezone_name, last_seen_at, campaigns(id)")
    .order("created_at", { ascending: true });
  if (error || !data) fail("ad accounts", error);
  return data.map((a: Raw) => ({
    id: a.id as string,
    metaAdAccountId: a.meta_ad_account_id as string,
    name: a.name as string,
    currency: a.currency as string,
    status: (a.status as string | null) ?? "active",
    timezoneName: (a.timezone_name as string | null) ?? null,
    lastSeenAt: (a.last_seen_at as string | null) ?? null,
    campaignCount: ((a.campaigns as unknown[]) ?? []).length,
  }));
}

export async function listCampaigns(): Promise<CampaignRow[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db
    .from("campaigns")
    .select("id, meta_campaign_id, name, status, effective_status, delivery_status, last_synced_at, last_sync_error, client_id, ad_account_id, client:clients(name), ad_account:meta_ad_accounts(meta_ad_account_id, name)")
    .order("created_at", { ascending: false });
  if (error || !data) fail("campaigns", error);
  return data.map((c: Raw) => {
    const client = one(c.client as { name: string } | null);
    const acc = one(c.ad_account as { meta_ad_account_id: string; name: string } | null);
    return {
      id: c.id as string,
      metaCampaignId: c.meta_campaign_id as string,
      name: c.name as string,
      status: c.status as string,
      // What Ads Manager shows (Active / In review / Completed ...), once synced.
      effectiveStatus: c.delivery_status && c.delivery_status !== "UNKNOWN" ? (c.delivery_status as string) : (c.effective_status as string),
      lastSyncedAt: (c.last_synced_at as string | null) ?? null,
      lastSyncError: (c.last_sync_error as string | null) ?? null,
      clientId: c.client_id as string,
      clientName: client?.name ?? "",
      adAccountId: c.ad_account_id as string,
      adAccountLabel: acc ? `${acc.name || "অ্যাড অ্যাকাউন্ট"} (${acc.meta_ad_account_id})` : "",
    };
  });
}

export async function listReportLinks(): Promise<ReportLinkRow[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db
    .from("report_links")
    .select("id, token_hint, label, created_at, expires_at, revoked_at, view_count, last_viewed_at, campaign:campaigns(id, name, meta_campaign_id, client:clients(name, status))")
    .order("created_at", { ascending: false });
  if (error || !data) fail("report links", error);
  return data.map((l: Raw) => {
    const cp = one(l.campaign as { id: string; name: string; meta_campaign_id: string; client: unknown } | null);
    const client = one((cp?.client ?? null) as { name: string; status: string } | null);
    return {
      id: l.id as string,
      tokenHint: l.token_hint as string,
      label: l.label as string,
      createdAt: l.created_at as string,
      expiresAt: (l.expires_at as string | null) ?? null,
      revokedAt: (l.revoked_at as string | null) ?? null,
      viewCount: l.view_count as number,
      lastViewedAt: (l.last_viewed_at as string | null) ?? null,
      campaignId: cp?.id ?? "",
      campaignName: cp?.name ?? "",
      metaCampaignId: cp?.meta_campaign_id ?? "",
      clientName: client?.name ?? "",
      clientStatus: client?.status ?? "active",
    };
  });
}

export async function listSyncRuns(limit = 20): Promise<SyncRunRow[]> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db
    .from("sync_runs")
    .select("id, trigger, started_at, finished_at, status, campaigns_synced, error")
    .order("started_at", { ascending: false })
    .limit(limit);
  if (error || !data) fail("sync history", error);
  return data.map((r: Raw) => ({
    id: r.id as string,
    trigger: r.trigger as string,
    startedAt: r.started_at as string,
    finishedAt: (r.finished_at as string | null) ?? null,
    status: r.status as string,
    campaignsSynced: r.campaigns_synced as number,
    error: (r.error as string | null) ?? null,
  }));
}

export interface MetaStatus {
  status: "active" | "invalid";
  metaUserName: string;
  tokenExpiresAt: string | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  connectedAt: string;
  /** Login ends within 7 days: show a "connect again" hint. */
  expiresSoon: boolean;
}

/** The current Meta connection, never the token itself. Null = not connected. */
export async function getMetaStatus(): Promise<MetaStatus | null> {
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("meta_connection_status");
  if (error) fail("Meta connection", error);
  const r = (Array.isArray(data) ? data[0] : data) as Raw | undefined;
  if (!r) return null;
  return {
    status: r.status as MetaStatus["status"],
    metaUserName: (r.meta_user_name as string | null) ?? "",
    tokenExpiresAt: (r.token_expires_at as string | null) ?? null,
    lastCheckedAt: (r.last_checked_at as string | null) ?? null,
    lastError: (r.last_error as string | null) ?? null,
    connectedAt: r.connected_at as string,
    expiresSoon: !!r.token_expires_at && new Date(r.token_expires_at as string).getTime() - Date.now() < 7 * 864e5,
  };
}

export interface OverviewData {
  clientCount: number;
  campaignCount: number;
  activeLinkCount: number;
  totalViews: number;
  spend30: number;
  messages30: number;
  daily: { date: string; spend: number }[];
  perCampaign: { id: string; name: string; metaCampaignId: string; clientName: string; status: string; spend: number; messages: number }[];
  lastSync: SyncRunRow | null;
  hasInsights: boolean;
}

/** Overview numbers. Spend and messages come only from synced Meta data. */
export async function getOverview(): Promise<OverviewData> {
  const db = await createSupabaseServerClient();
  const today = new Date();
  const dates = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - (29 - i)));
    return d.toISOString().slice(0, 10);
  });

  const [clients, campaigns, links, insights, runs] = await Promise.all([
    db.from("clients").select("id", { count: "exact", head: true }),
    listCampaigns(),
    db.from("report_links").select("revoked_at, expires_at, view_count"),
    db.from("campaign_insights_daily").select("campaign_id, date, spend_usd, messages").gte("date", dates[0]),
    listSyncRuns(1),
  ]);
  if (clients.error) fail("clients", clients.error);
  if (links.error || !links.data) fail("report links", links.error);
  if (insights.error || !insights.data) fail("insights", insights.error);

  const rows = insights.data as { campaign_id: string; date: string; spend_usd: number | string; messages: number }[];
  const byDate = new Map<string, number>();
  const byCampaign = new Map<string, { spend: number; messages: number }>();
  for (const r of rows) {
    const spend = Number(r.spend_usd);
    byDate.set(r.date, (byDate.get(r.date) ?? 0) + spend);
    const c = byCampaign.get(r.campaign_id) ?? { spend: 0, messages: 0 };
    c.spend += spend;
    c.messages += Number(r.messages);
    byCampaign.set(r.campaign_id, c);
  }
  const linkRows = links.data as { revoked_at: string | null; expires_at: string | null; view_count: number }[];

  return {
    clientCount: clients.count ?? 0,
    campaignCount: campaigns.length,
    activeLinkCount: linkRows.filter((l) => linkIsActive(l)).length,
    totalViews: linkRows.reduce((a, l) => a + l.view_count, 0),
    spend30: [...byDate.values()].reduce((a, v) => a + v, 0),
    messages30: [...byCampaign.values()].reduce((a, v) => a + v.messages, 0),
    daily: dates.map((date) => ({ date, spend: Math.round((byDate.get(date) ?? 0) * 100) / 100 })),
    perCampaign: campaigns.map((c) => ({
      id: c.id,
      name: c.name,
      metaCampaignId: c.metaCampaignId,
      clientName: c.clientName,
      status: c.effectiveStatus,
      spend: byCampaign.get(c.id)?.spend ?? 0,
      messages: byCampaign.get(c.id)?.messages ?? 0,
    })),
    lastSync: runs[0] ?? null,
    hasInsights: rows.length > 0,
  };
}
