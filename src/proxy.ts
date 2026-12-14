import { NextResponse, type NextRequest } from "next/server";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { refreshSession } from "@/lib/supabase/proxy";

/**
 * First line of defence for the admin console: no Supabase session means a
 * redirect to /login. The admin layout then checks the admin allow-list on
 * the server (requireAdmin), which is the real security check.
 */
export async function proxy(request: NextRequest) {
  const { response, userId, configured } = await refreshSession(request);

  if (!configured) {
    // Local prototype without Supabase keys: allow, the pages show mock data.
    if (PROTOTYPE_MODE) return response;
    return NextResponse.redirect(new URL("/login?error=config", request.url));
  }

  if (!userId) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
