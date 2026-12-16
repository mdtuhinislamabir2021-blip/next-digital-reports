import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const ALLOWED_NEXT = new Set(["/login/new-password", "/admin"]);

/**
 * GET /auth/confirm: the page a Supabase email link (password reset) lands
 * on. Turns the one-time code into a session cookie, then sends the admin
 * to set a new password. Only fixed, same-site destinations are allowed.
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const nextParam = url.searchParams.get("next") ?? "/login/new-password";
  const next = ALLOWED_NEXT.has(nextParam) ? nextParam : "/login/new-password";
  const fail = NextResponse.redirect(new URL("/login/forgot?error=link", request.url), { status: 303 });
  if (!supabasePublicConfig()) return fail;

  const supabase = await createSupabaseServerClient();
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  let ok = false;
  if (code && code.length <= 512) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && tokenHash.length <= 512 && type === "recovery") {
    ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
  }
  if (!ok) return fail;

  const res = NextResponse.redirect(new URL(next, request.url), { status: 303 });
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
