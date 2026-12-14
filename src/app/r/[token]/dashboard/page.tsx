import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ClientShell } from "@/components/layout/ClientShell";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { getVerifiedCampaign } from "@/lib/reportLinks";
import { supabasePublicConfig } from "@/lib/supabase/config";

async function Report({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (supabasePublicConfig()) {
    // Server-side check of the signed cookie AND the link in the database.
    const access = await getVerifiedCampaign(token);
    if (!access) redirect(`/r/${token}`);
    // The real report (from synced Meta data) is built in a later stage.
    return (
      <ClientShell banner={false}>
        <div className="mx-auto max-w-md py-16 text-center">
          <h1 className="text-2xl font-bold">Hi {access.clientName}, your access is confirmed.</h1>
          <p className="mt-2 text-zinc-400">Your campaign results will appear here as soon as data sync is switched on.</p>
        </div>
      </ClientShell>
    );
  }
  if (PROTOTYPE_MODE) {
    const { ClientDashboardScreen } = await import("@/screens/client/ClientDashboardScreen");
    return <ClientDashboardScreen token={token} />;
  }
  redirect(`/r/${token}`);
}

export default function Page(props: { params: Promise<{ token: string }> }) {
  return <Suspense><Report params={props.params} /></Suspense>;
}
