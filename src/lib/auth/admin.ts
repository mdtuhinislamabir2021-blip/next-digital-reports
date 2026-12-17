import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface AdminUser {
  id: string;
  email: string;
  role: "owner" | "admin";
}

/**
 * Returns the signed-in admin, or null. "Admin" means: a verified Supabase
 * session AND a row in public.admins (the allow-list). Checked once per
 * request (the layout and the page share the answer).
 */
export const getAdmin = cache(async function getAdmin(): Promise<AdminUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  if (!userId) return null;
  // RLS lets a user read public.admins only if they are an admin themselves.
  const { data: row } = await supabase
    .from("admins")
    .select("user_id, email, role")
    .eq("user_id", userId)
    .maybeSingle();
  if (!row) return null;
  return { id: row.user_id as string, email: row.email as string, role: row.role as AdminUser["role"] };
});

/**
 * Use at the top of every admin page, layout, Server Action and admin API
 * route. Redirects away if the visitor is not an admin.
 * Returns null only in local prototype mode without Supabase keys.
 */
export async function requireAdmin(): Promise<AdminUser | null> {
  // Always decide per request, never at build time.
  await connection();
  if (!supabasePublicConfig()) {
    if (PROTOTYPE_MODE) return null;
    redirect("/login?error=config");
  }
  const admin = await getAdmin();
  if (!admin) redirect("/login?error=not_admin");
  return admin;
}
