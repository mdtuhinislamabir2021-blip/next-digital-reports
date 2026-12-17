import { listAdAccounts, listCampaigns, listClients } from "@/lib/data/admin";
import { LiveCampaignsScreen } from "@/screens/live/LiveCampaignsScreen";
import { adminPage } from "../adminPage";

export default adminPage({
  title: "ক্যাম্পেইন",
  prototype: async () => { const { CampaignsScreen } = await import("@/screens/admin/CampaignsScreen"); return <CampaignsScreen />; },
  live: async (email) => {
    const [campaigns, clients, adAccounts] = await Promise.all([listCampaigns(), listClients(), listAdAccounts()]);
    return <LiveCampaignsScreen campaigns={campaigns} clients={clients} adAccounts={adAccounts} adminEmail={email} />;
  },
});
