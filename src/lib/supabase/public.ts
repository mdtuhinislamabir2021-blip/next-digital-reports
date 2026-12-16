import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { supabasePublicConfig } from "./config";

/**
 * Supabase client with ONLY the public (publishable) key and no user
 * session. Row Level Security blocks every table for it; it can call just
 * the narrow report_* database functions used by client report pages.
 * The website never uses the Supabase secret key.
 */
let cached: SupabaseClient | null = null;

export function createSupabasePublicClient(): SupabaseClient {
  if (cached) return cached;
  const cfg = supabasePublicConfig();
  if (!cfg) throw new Error("Supabase is not configured.");
  cached = createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  return cached;
}
