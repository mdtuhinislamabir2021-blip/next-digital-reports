import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NewPasswordScreen } from "@/screens/LoginScreen";
import { setNewPassword } from "../actions";

async function NewPassword() {
  await connection();
  if (!supabasePublicConfig()) redirect("/login?error=config");
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/login/forgot?error=link");
  return <NewPasswordScreen action={setNewPassword} />;
}

export default function Page() {
  return (
    <Suspense>
      <NewPassword />
    </Suspense>
  );
}
