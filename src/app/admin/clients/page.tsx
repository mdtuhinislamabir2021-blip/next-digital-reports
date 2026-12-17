import { listClients } from "@/lib/data/admin";
import { LiveClientsScreen } from "@/screens/live/LiveClientsScreen";
import { adminPage } from "../adminPage";

export default adminPage({
  title: "ক্লায়েন্ট",
  prototype: async () => { const { ClientsScreen } = await import("@/screens/admin/ClientsScreen"); return <ClientsScreen />; },
  live: async (email) => <LiveClientsScreen clients={await listClients()} adminEmail={email} />,
});
