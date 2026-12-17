import { PageLoading } from "@/components/PageLoading";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth/admin";

/**
 * Every /admin page passes through this server-side check. Signed-out
 * visitors and signed-in users who are not on the admin allow-list are
 * redirected to /login before any admin content is sent.
 */
async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return children;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageLoading />}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
