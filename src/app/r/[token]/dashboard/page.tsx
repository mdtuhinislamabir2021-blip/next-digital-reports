import { Suspense } from "react";
import { ClientDashboardScreen } from "@/screens/client/ClientDashboardScreen";

async function Report({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ClientDashboardScreen token={token} />;
}

export default function Page(props: { params: Promise<{ token: string }> }) {
  return <Suspense><Report params={props.params} /></Suspense>;
}
