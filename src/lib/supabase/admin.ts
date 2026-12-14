import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase client with the SECRET key. It bypasses Row Level Security, so:
 *  - it may only be imported by server code ("server-only" enforces this),
 *  - it is used only for client report pages (after the link token is
 *    verified) and the Meta sync job,
 *  - every query must be scoped by IDs that came from the database, never
 *    from the browser.
 */
let cached: SupabaseClient | null = null;

export function createSupabaseSecretClient(): SupabaseClient {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secret) throw new Error("Supabase secret key is not configured on the server.");
  cached = createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cached;
}
