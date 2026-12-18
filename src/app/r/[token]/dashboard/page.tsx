import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { getClientReport } from "@/lib/reportLinks";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { ReportView } from "@/screens/client/ReportView";

async function Report({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (supabasePublicConfig()) {
    await connection();
    // The database re-checks the session cookie, the link and the client,
    // and decides which campaign this is. Nothing comes from the browser.
    const report = await getClientReport(token);
    if (!report) redirect(`/r/${token}`);
    return <ReportView data={report} liveToken={token} />;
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
