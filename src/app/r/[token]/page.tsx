import { Suspense } from "react";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { getReportGate } from "@/lib/reportLinks";
import { supabasePublicConfig } from "@/lib/supabase/config";
import { ReportGateScreen, ReportInactiveScreen } from "@/screens/client/ReportGateScreen";

async function Gate({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (supabasePublicConfig()) {
    const gate = await getReportGate(token);
    return gate.state === "active" ? <ReportGateScreen token={token} clientName={gate.clientName} /> : <ReportInactiveScreen />;
  }
  if (PROTOTYPE_MODE) {
    const { ClientAccessScreen } = await import("@/screens/client/ClientAccessScreen");
    return <ClientAccessScreen token={token} />;
  }
  return <ReportInactiveScreen />;
}

export default function Page(props: { params: Promise<{ token: string }> }) {
  return <Suspense><Gate params={props.params} /></Suspense>;
}
