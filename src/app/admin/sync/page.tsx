import { listSyncRuns } from "@/lib/data/admin";
import { LiveSyncScreen } from "@/screens/live/LivePendingScreen";
import { adminPage } from "../adminPage";

export default adminPage({
  title: "সিঙ্ক",
  prototype: async () => { const { SyncScreen } = await import("@/screens/admin/SyncScreen"); return <SyncScreen />; },
  live: async (email) => <LiveSyncScreen runs={await listSyncRuns()} adminEmail={email} />,
});
