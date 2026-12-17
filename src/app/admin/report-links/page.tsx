import { listCampaigns, listReportLinks } from "@/lib/data/admin";
import { LiveReportLinksScreen } from "@/screens/live/LiveReportLinksScreen";
import { adminPage } from "../adminPage";

export default adminPage({
  title: "রিপোর্ট লিংক",
  prototype: async () => { const { ReportLinksScreen } = await import("@/screens/admin/ReportLinksScreen"); return <ReportLinksScreen />; },
  live: async (email) => {
    const [links, campaigns] = await Promise.all([listReportLinks(), listCampaigns()]);
    return <LiveReportLinksScreen links={links} campaigns={campaigns} adminEmail={email} />;
  },
});
