import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/security/origin";
import { verifyReportAccess } from "@/lib/reportLinks";

/**
 * POST /api/report/verify  { token, campaignId }
 * Checks a client's report link + campaign ID on the server. On success an
 * HttpOnly cookie scoped to /r/<token> is set. Every failure returns the
 * same message so nobody can learn which part was wrong.
 */
export async function POST(request: NextRequest) {
  const noStore = { "Cache-Control": "no-store" };
  if (!isSameOrigin(request)) return NextResponse.json({ ok: false }, { status: 403, headers: noStore });

  let body: { token?: unknown; campaignId?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "ভুল অনুরোধ" }, { status: 400, headers: noStore });
  }
  const token = typeof body.token === "string" ? body.token : "";
  // Vercel sets x-forwarded-for; its first entry is the visitor's IP.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";

  const result = await verifyReportAccess(token, body.campaignId, ip);
  if (result.ok) return NextResponse.json({ ok: true }, { headers: noStore });
  if (result.reason === "rate_limited") {
    return NextResponse.json(
      { ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।" },
      { status: 429, headers: noStore },
    );
  }
  return NextResponse.json(
    { ok: false, error: "ক্যাম্পেইন আইডিটি এই লিংকের সাথে মেলেনি, অথবা লিংকটি আর চালু নেই। আইডিটি আবার দেখে লিখুন।" },
    { status: 401, headers: noStore },
  );
}
