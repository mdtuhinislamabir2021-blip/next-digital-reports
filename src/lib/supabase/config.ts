import { SUPABASE_PROJECT } from "./project";

/**
 * Supabase settings. The URL and publishable key are safe for the browser
 * (security comes from RLS). The website never uses the secret key.
 *
 * Order: environment variables first (NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, or the older ..._ANON_KEY), then the
 * project defaults in ./project.ts. The prototype preview build
 * (NEXT_PUBLIC_PROTOTYPE_MODE=true) never uses the defaults.
 */
export function supabasePublicConfig(): { url: string; key: string } | null {
  const prototype = process.env.NEXT_PUBLIC_PROTOTYPE_MODE === "true";
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || (prototype ? "" : SUPABASE_PROJECT.url);
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    (prototype ? "" : SUPABASE_PROJECT.publishableKey);
  return url && key ? { url, key } : null;
}
