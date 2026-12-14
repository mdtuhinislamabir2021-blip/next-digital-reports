import { Suspense } from "react";
import { ClientAccessScreen } from "@/screens/client/ClientAccessScreen";

async function Gate({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <ClientAccessScreen token={token} />;
}

export default function Page(props: { params: Promise<{ token: string }> }) {
  return <Suspense><Gate params={props.params} /></Suspense>;
}
