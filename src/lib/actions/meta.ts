"use server";

/**
 * Meta actions for the admin Meta page.
 *
 * The website never sees a Meta token. Connecting and syncing run in Supabase
 * Edge Functions (meta-connect, meta-sync), which keep the token in Supabase
 * Vault. These actions only start those flows for a signed-in admin.
 */
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/admin";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SyncResult =
  | { ok: true; message: string }
  | { ok: false; error: string };

async function siteOrigin(): Promise<string> {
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

function functionsUrl(name: string): string {
  const cfg = supabasePublicConfig();
  if (!cfg) throw new Error("Supabase is not configured.");
  return `${cfg.url.replace(/\/+$/, "")}/functions/v1/${name}`;
}

/** Starts "Connect with Facebook": a one-time state, then off to Meta's login. */
export async function connectMeta(): Promise<void> {
  const me = await requireAdmin();
  if (!me) throw new Error("Supabase is not configured.");
  const db = await createSupabaseServerClient();
  const { data, error } = await db.rpc("meta_oauth_begin", { p_return_to: await siteOrigin() });
  if (error || typeof data !== "string") {
    console.error("[meta connect]", error?.message);
    redirect("/admin/meta?error=start");
  }
  redirect(`${functionsUrl("meta-connect")}?state=${encodeURIComponent(data)}`);
}

/** Runs a sync now, as this admin. The function checks the admin again. */
export async function syncMetaNow(): Promise<SyncResult> {
  const me = await requireAdmin();
  if (!me) return { ok: false, error: "Supabase is not configured." };
  const cfg = supabasePublicConfig()!;
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) return { ok: false, error: "Your login has expired. Please sign in again." };

  let res: Response;
  try {
    res = await fetch(functionsUrl("meta-sync"), {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, apikey: cfg.key, "Content-Type": "application/json" },
      body: "{}",
      cache: "no-store",
    });
  } catch (e) {
    console.error("[meta sync]", e);
    return { ok: false, error: "Could not reach the sync service. Please try again." };
  }
  const body = (await res.json().catch(() => ({}))) as {
    ok?: boolean; status?: string; synced?: number; total?: number; error?: string;
  };
  revalidatePath("/admin", "layout");
  if (res.status === 409) return { ok: false, error: "Meta is not connected yet. Connect Facebook first." };
  if (!res.ok || body.status === undefined) {
    return { ok: false, error: body.error ? `Sync failed: ${body.error}` : "Sync failed. Please try again." };
  }
  const msg = `${body.synced ?? 0} of ${body.total ?? 0} campaigns updated.`;
  if (body.status === "success") return { ok: true, message: `Sync finished. ${msg}` };
  if (body.status === "partial") return { ok: true, message: `Sync finished with problems. ${msg} See the campaign list for details.` };
  return { ok: false, error: `Sync failed. ${msg} See the campaign list for details.` };
}

export interface MetaCampaignOption {
  id: string;
  name: string;
  /** As Ads Manager shows it: ACTIVE, IN_REVIEW, PROCESSING, ERROR, REJECTED or COMPLETED. */
  status: string;
  endsAt: string | null;
  pageId: string | null;
  pageName: string | null;
}
export type CampaignListResult = { ok: true; campaigns: MetaCampaignOption[] } | { ok: false; error: string };

/** Campaigns in one ad account, straight from Meta (via the meta-campaigns function). */
export async function listMetaCampaigns(adAccountId: string): Promise<CampaignListResult> {
  const me = await requireAdmin();
  if (!me) return { ok: false, error: "Supabase is not configured." };
  if (!/^[0-9a-f-]{36}$/i.test(adAccountId)) return { ok: false, error: "Choose an ad account." };
  const cfg = supabasePublicConfig()!;
  const db = await createSupabaseServerClient();
  const { data } = await db.auth.getSession();
  const accessToken = data.session?.access_token;
  if (!accessToken) return { ok: false, error: "Your login has expired. Please sign in again." };
  try {
    const res = await fetch(functionsUrl("meta-campaigns"), {
      method: "POST",
      headers: { Authorization: `Bearer ${accessToken}`, apikey: cfg.key, "Content-Type": "application/json" },
      body: JSON.stringify({ adAccountId }),
      cache: "no-store",
    });
    const body = (await res.json().catch(() => ({}))) as { campaigns?: MetaCampaignOption[]; error?: string };
    if (!res.ok || !Array.isArray(body.campaigns)) return { ok: false, error: body.error ?? "Could not load campaigns from Meta." };
    return { ok: true, campaigns: body.campaigns };
  } catch (e) {
    console.error("[meta campaigns]", e);
    return { ok: false, error: "Could not reach Meta. Please try again." };
  }
}
