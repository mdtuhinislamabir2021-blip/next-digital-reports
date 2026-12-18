import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/security/origin";
import { refreshClientReport } from "@/lib/reportLinks";

/**
 * POST /r/<token>/refresh
 * Called by the open report page: fetches the latest numbers for this link's
 * campaign from Meta (on the server). Lives under /r/<token> because the
 * report session cookie is only sent to that path.
 */
export async function POST(request: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const noStore = { "Cache-Control": "no-store" };
  if (!isSameOrigin(request)) return NextResponse.json({ updated: false }, { status: 403, headers: noStore });
  const { token } = await ctx.params;
  const updated = await refreshClientReport(token);
  return NextResponse.json({ updated }, { headers: noStore });
}
