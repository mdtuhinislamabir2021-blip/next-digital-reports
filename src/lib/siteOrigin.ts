import "server-only";
import { headers } from "next/headers";

/**
 * The address links in emails and Meta sign-in should point back to.
 * In production this never comes from request headers, so nobody can make a
 * password-reset email point at another site by faking the Host header.
 */
export async function siteOrigin(): Promise<string> {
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
