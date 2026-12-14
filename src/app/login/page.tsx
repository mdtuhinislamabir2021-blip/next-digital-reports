import { Suspense } from "react";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { LoginScreen } from "@/screens/LoginScreen";
import { signIn } from "./actions";

async function Login({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  // Local prototype without Supabase keys keeps the old "any password" demo.
  if (!supabasePublicConfig() && PROTOTYPE_MODE) return <LoginScreen />;
  return <LoginScreen action={signIn} notice={one(sp.error)} next={one(sp.next)} />;
}

export default function Page(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Suspense>
      <Login searchParams={props.searchParams} />
    </Suspense>
  );
}
