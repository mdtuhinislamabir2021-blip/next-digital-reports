import type { NextRequest } from "next/server";

/**
 * CSRF guard for POST route handlers: the request must come from a page on
 * this same site. Browsers always send Origin on cross-site POSTs.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin || origin === "null") return request.headers.get("sec-fetch-site") === "same-origin";
  // On Vercel the public host is in x-forwarded-host; locally it is Host.
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
