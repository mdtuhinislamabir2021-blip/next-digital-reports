// Server-side helpers shared by the Meta Edge Functions (Deno).
// These run inside Supabase, never in the browser and never on Vercel.
import postgres from "npm:postgres@3.4.7";
import { createClient } from "npm:@supabase/supabase-js@2";
import { GRAPH, hmacSha256Hex } from "./meta.ts";

export function env(name: string): string {
  const v = Deno.env.get(name);
  if (!v) throw new Error(`Missing setting ${name}`);
  return v;
}

let _sql: ReturnType<typeof postgres> | null = null;
/** Direct database connection as the database owner (can read Vault). */
export function db() {
  if (!_sql) _sql = postgres(env("SUPABASE_DB_URL"), { prepare: false, max: 3, idle_timeout: 20 });
  return _sql;
}

export const supabaseUrl = () => env("SUPABASE_URL").replace(/\/+$/, "");
export const callbackUrl = () => `${supabaseUrl()}/functions/v1/meta-connect`;

export function publishableKey(): string {
  const keys = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS");
  if (keys) {
    try {
      const k = JSON.parse(keys);
      if (k.default) return k.default;
    } catch { /* fall through */ }
  }
  return env("SUPABASE_ANON_KEY");
}

/** The signed-in admin behind an "Authorization: Bearer <user JWT>" header, or null. */
export async function adminFromRequest(req: Request): Promise<string | null> {
  const m = /^Bearer\s+(.+)$/i.exec(req.headers.get("authorization") ?? "");
  if (!m) return null;
  const client = createClient(supabaseUrl(), publishableKey(), { auth: { persistSession: false } });
  const { data, error } = await client.auth.getClaims(m[1]);
  const sub = data?.claims?.sub;
  if (error || typeof sub !== "string") return null;
  const rows = await db()`select 1 from public.admins where user_id = ${sub}`;
  return rows.length ? sub : null;
}

export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export class MetaError extends Error {
  constructor(message: string, readonly meta?: { code?: number; error_subcode?: number; type?: string }) {
    super(message);
  }
}

/** GET a Graph API URL with the token in a header plus appsecret_proof. */
export async function graphGet<T = Record<string, unknown>>(url: string, token: string): Promise<T> {
  const u = new URL(url);
  u.searchParams.set("appsecret_proof", await hmacSha256Hex(env("META_APP_SECRET"), token));
  const res = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body?.error) {
    const e = body?.error ?? {};
    throw new MetaError(String(e.message ?? `Meta request failed (${res.status})`).slice(0, 300), e);
  }
  return body as T;
}

/** Follows paging.next and returns every row of a Graph API list. */
export async function graphList<T = Record<string, unknown>>(url: string, token: string, maxPages = 40): Promise<T[]> {
  const out: T[] = [];
  let next: string | null = url;
  for (let i = 0; next && i < maxPages; i++) {
    const page: { data?: T[]; paging?: { next?: string } } = await graphGet(next, token);
    out.push(...(page.data ?? []));
    const n = page.paging?.next;
    // Only ever follow links back to the Graph API.
    next = n && n.startsWith("https://graph.facebook.com/") ? n : null;
  }
  return out;
}

export { GRAPH };

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export const redirect = (to: string) =>
  new Response(null, { status: 302, headers: { Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
