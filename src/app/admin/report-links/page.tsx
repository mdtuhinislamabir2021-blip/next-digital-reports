import { StagePending } from "@/components/StagePending";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";

// Prototype screens (mock data) load only in prototype mode. Production
// shows a placeholder until this page is connected to the database.
export default async function Page() {
  if (!PROTOTYPE_MODE) return <StagePending title="Report links" />;
  const { ReportLinksScreen } = await import("@/screens/admin/ReportLinksScreen");
  return <ReportLinksScreen />;
}
