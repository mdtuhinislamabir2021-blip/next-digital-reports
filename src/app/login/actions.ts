"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabasePublicConfig } from "@/lib/supabase/config";

export interface SignInState {
  error: string | null;
}

const GENERIC = "Email or password is incorrect, or this account is not an admin.";

/** Only allow redirects to admin pages on this site (no open redirects). */
function safeNext(value: FormDataEntryValue | null): string {
  const v = typeof value === "string" ? value : "";
  return /^\/admin(\/[A-Za-z0-9/_-]*)?$/.test(v) ? v : "/admin";
}

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  if (!supabasePublicConfig()) return { error: "Sign-in is not set up yet (Supabase keys missing on the server)." };

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password || email.length > 254 || password.length > 200) return { error: GENERIC };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: GENERIC };

  // Signed in, but are they on the admin allow-list?
  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  if (!admin) {
    await supabase.auth.signOut();
    return { error: GENERIC };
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
