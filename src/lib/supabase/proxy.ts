import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublicConfig } from "./config";

/**
 * Runs in src/proxy.ts on admin routes: refreshes the Supabase session
 * cookie and reports whether someone is signed in. The real admin check
 * (is this user in public.admins?) happens again on the server in
 * requireAdmin(), because a proxy alone is not a security boundary.
 */
export async function refreshSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const cfg = supabasePublicConfig();
  if (!cfg) return { response, userId: null as string | null, configured: false };

  const supabase = createServerClient(cfg.url, cfg.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(toSet, headers) {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([k, v]) => response.headers.set(k, v));
      },
    },
  });

  // getClaims() verifies the JWT; do not put code between client creation and this call.
  const { data } = await supabase.auth.getClaims();
  const userId = (data?.claims?.sub as string | undefined) ?? null;
  return { response, userId, configured: true };
}
