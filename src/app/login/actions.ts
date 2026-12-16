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

const GENERIC = "Email or password is incorrect, or this account is not an admin.";

/** Only allow redirects to admin pages on this site (no open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return /^\/admin(\/[A-Za-z0-9/_-]*)?$/.test(v) ? v : "/admin";
}

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 254);
  if (!supabasePublicConfig()) return { error: "Sign-in is not set up yet (Supabase keys missing on the server).", email };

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
  if (!supabasePublicConfig()) return { error: "Sign-in is not set up yet (Supabase keys missing on the server)." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };

  const supabase = await createSupabaseServerClient();
  const redirectTo = `${await siteOrigin()}/auth/confirm?next=/login/new-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  if (error && error.status === 429) return { error: "Too many reset emails. Please wait a few minutes and try again." };
  return { error: null, sent: true };
}

/* --------------------------- Set a new password --------------------------- */

export interface NewPasswordState {
  error: string | null;
}

export async function setNewPassword(_prev: NewPasswordState, form: FormData): Promise<NewPasswordState> {
  if (!supabasePublicConfig()) return { error: "Sign-in is not set up yet." };
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirm") ?? "");
  if (password.length < 10) return { error: "Use at least 10 characters." };
  if (password.length > 200) return { error: "That password is too long." };
  if (password !== confirm) return { error: "The two passwords don't match." };

  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { error: "This reset link has expired. Please ask for a new one." };

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    if (error.code === "same_password") return { error: "Choose a password you haven't used here before." };
    if (error.code === "weak_password") return { error: "That password is too weak. Try a longer one." };
    return { error: "Could not save the new password. Please ask for a new reset link." };
  }

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", userId).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    redirect("/login?error=not_admin");
  }
  await supabase.from("audit_log").insert({ admin_id: userId, action: "admin.password_reset", target_type: "admin", target_id: userId });
  redirect("/admin");
}
