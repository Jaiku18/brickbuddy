import { openui } from "@/lib/openui";
import { getVisitor, visitorUserId } from "@/lib/visitor";
import { NextResponse } from "next/server";

/**
 * Mints the short-lived fct_ token the browser uses for the storage plane.
 * The token binds its scope: storage calls are locked to its user_id/app_id.
 * Each browser is its own anonymous visitor (a cookie set here), so visitors never see
 * each other's chats. With real sign-in, use the signed-in user's id instead.
 */
export async function POST(req: Request) {
  try {
    const visitor = getVisitor(req);
    const { token, expires_at } = await openui.createFrontendToken({ userId: visitorUserId(visitor.id) });
    const res = NextResponse.json({ token, expires_at });
    if (visitor.setCookie) res.headers.append("Set-Cookie", visitor.setCookie);
    return res;
  } catch (error) {
    // A missing THESYS_API_KEY has no status: let it surface as is.
    const status = (error as { status?: number }).status;
    if (status === undefined) throw error;
    console.error("[frontend-token] mint failed:", status, (error as Error).message);
    return NextResponse.json({ error: { message: (error as Error).message } }, { status });
  }
}
