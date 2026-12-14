"use server";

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
