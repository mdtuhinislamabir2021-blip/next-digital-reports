"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabasePublicConfig } from "@/lib/supabase/config";

export interface SignInState {
  error: string | null;
  /** Echoed back so the email field stays filled after an error. */
  email?: string;
}

const GENERIC = "ইমেইল বা পাসওয়ার্ড ভুল, অথবা এই অ্যাকাউন্টটি অ্যাডমিন নয়।";

/** Only allow redirects to admin pages on this site (no open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return /^\/admin(\/[A-Za-z0-9/_-]*)?$/.test(v) ? v : "/admin";
}

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  if (!supabasePublicConfig()) return { error: "লগইন এখনো চালু হয়নি (সার্ভারে Supabase-এর কী নেই)।", email };

  const password = String(form.get("password") ?? "");
  if (!email || !password || password.length > 200) return { error: GENERIC, email };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: GENERIC, email };

  // Signed in, but are they on the admin allow-list?
  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { error: GENERIC, email };
  }

  await supabase.from("audit_log").insert({ admin_id: data.user.id, action: "admin.sign_in", target_type: "admin", target_id: data.user.id });
  redirect(safeNext(form.get("next")));
}

export async function signOut(): Promise<void> {
  if (supabasePublicConfig()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}

/* --------------------------- Forgot password --------------------------- */

export interface ResetState {
  error: string | null;
  sent?: boolean;
}

async function siteOrigin(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL;
  if (configured && /^https?:\/\//.test(configured)) return configured.replace(/\/+$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Emails a password-reset link. Always answers the same way, so nobody can
 * use this form to find out which emails have accounts.
 */
export async function requestPasswordReset(_prev: ResetState, form: FormData): Promise<ResetState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  if (!supabasePublicConfig()) return { error: "লগইন এখনো চালু হয়নি (সার্ভারে Supabase-এর কী নেই)।" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "সঠিক ইমেইল ঠিকানা দিন।" };

  const supabase = await createSupabaseServerClient();
  const redirectTo = `${await siteOrigin()}/auth/confirm?next=/login/new-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error && error.status === 429) return { error: "অনেকবার রিসেট ইমেইল চাওয়া হয়েছে। কয়েক মিনিট পরে আবার চেষ্টা করুন।" };
  return { error: null, sent: true };
}

/* --------------------------- Set a new password --------------------------- */

export interface NewPasswordState {
  error: string | null;
}

export async function setNewPassword(_prev: NewPasswordState, form: FormData): Promise<NewPasswordState> {
  if (!supabasePublicConfig()) return { error: "লগইন এখনো চালু হয়নি।" };
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 10) return { error: "কমপক্ষে ১০ অক্ষর দিন।" };
  if (password.length > 200) return { error: "পাসওয়ার্ডটি অনেক লম্বা।" };
  if (password !== confirm) return { error: "দুটি পাসওয়ার্ড মেলেনি।" };

  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { error: "রিসেট লিংকের মেয়াদ শেষ। নতুন লিংক চান।" };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "আগে ব্যবহার করেননি এমন পাসওয়ার্ড দিন।" };
    if (error.code === "weak_password") return { error: "পাসওয়ার্ডটি দুর্বল। আরো লম্বা পাসওয়ার্ড দিন।" };
    return { error: "নতুন পাসওয়ার্ড সেভ করা যায়নি। নতুন রিসেট লিংক চান।" };
  }

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    redirect("/login?error=not_admin");
  }
  await supabase.from("audit_log").insert({ admin_id: userId, action: "admin.password_reset", target_type: "admin", target_id: userId });
  redirect("/admin");
}
