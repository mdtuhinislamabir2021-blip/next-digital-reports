import { getOverview } from "@/lib/data/admin";
import { LiveOverviewScreen } from "@/screens/live/LiveOverviewScreen";
import { adminPage } from "./adminPage";

export default adminPage({
  title: "ড্যাশবোর্ড",
  prototype: async () => { const { OverviewScreen } = await import("@/screens/admin/OverviewScreen"); return <OverviewScreen />; },
  live: async (email) => <LiveOverviewScreen data={await getOverview()} adminEmail={email} />,
});
