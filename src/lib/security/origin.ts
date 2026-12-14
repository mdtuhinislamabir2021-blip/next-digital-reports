import type { NextRequest } from "next/server";

/**
 * CSRF guard for POST route handlers: the request must come from a page on
 * this same site. Browsers always send Origin on cross-site POSTs.
 */
export function isSameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.headers.get("sec-fetch-site") === "same-origin";
  try {
    return new URL(origin).host === request.nextUrl.host;
  } catch {
    return false;
  }
}
