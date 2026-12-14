import { LiveMetaScreen } from "@/screens/live/LivePendingScreen";
import { adminPage } from "../adminPage";

export default adminPage({
  title: "Meta connection",
  prototype: async () => { const { MetaScreen } = await import("@/screens/admin/MetaScreen"); return <MetaScreen />; },
  live: async (email) => <LiveMetaScreen adminEmail={email} />,
});
