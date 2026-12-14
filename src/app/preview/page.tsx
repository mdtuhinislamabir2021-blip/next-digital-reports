import { notFound } from "next/navigation";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";

// The clickable prototype (mock data). Only exists in prototype mode.
export default async function PreviewPage() {
  if (!PROTOTYPE_MODE) notFound();
  const { PreviewApp } = await import("@/screens/PreviewApp");
  return <PreviewApp />;
}
