/**
 * Supabase settings. The URL and publishable key are safe for the browser
 * (security comes from RLS). The secret key is read only in server files.
 *
 * Newer Supabase projects show "Publishable key" (sb_publishable_...) and
 * "Secret key" (sb_secret_...). Older projects show "anon" and
 * "service_role". Either naming works here.
 */
export function supabasePublicConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}
