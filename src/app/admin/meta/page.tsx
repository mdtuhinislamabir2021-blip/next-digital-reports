import { getMetaStatus, listAdAccounts } from "@/lib/data/admin";
import { LiveMetaScreen } from "@/screens/live/LivePendingScreen";
import { adminPage } from "../adminPage";

export default adminPage({
  title: "Meta connection",
  prototype: async () => { const { MetaScreen } = await import("@/screens/admin/MetaScreen"); return <MetaScreen />; },
  live: async (email) => {
    const [status, adAccounts] = await Promise.all([getMetaStatus(), listAdAccounts()]);
    return <LiveMetaScreen status={status} adAccounts={adAccounts} adminEmail={email} />;
  },
});
