import { PageLoading } from "@/components/PageLoading";
import { Suspense, type ReactNode } from "react";
import { StagePending } from "@/components/StagePending";
import { requireAdmin } from "@/lib/auth/admin";
import { PROTOTYPE_MODE } from "@/lib/mock/guard";
import { supabasePublicConfig } from "@/lib/supabase/config";

/**
 * Chooses what an admin page shows:
 *  - Supabase configured  → the real page (server-checked admin, real data)
 *  - no Supabase, local dev → the old clickable prototype (mock data)
 *  - no Supabase, production → a placeholder (never mock data)
 */
export function adminPage(opts: {
  title: string;
  prototype: () => Promise<ReactNode>;
  live: (adminEmail: string) => Promise<ReactNode>;
}) {
  async function Live() {
    const me = await requireAdmin();
    return opts.live(me?.email ?? "");
  }
  return async function Page() {
    if (!supabasePublicConfig()) {
      if (PROTOTYPE_MODE) return opts.prototype();
      return <StagePending title={opts.title} />;
    }
    return (
      <Suspense fallback={<PageLoading />}>
        <Live />
      </Suspense>
    );
  };
}
