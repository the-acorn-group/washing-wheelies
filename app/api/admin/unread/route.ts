import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { countUnreadMessages } from "@/lib/messages";

// Unread count for the nav badge. The admin layout is deliberately data-free
// so the app shell paints instantly at PWA launch, so the badge fills itself
// in from here instead of blocking the shell on a query.
//
// The proxy only matches /admin/:path*, so this route checks the session
// itself rather than relying on the cookie gate.
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await getAdminSession();
  if (!session) return NextResponse.json({ unread: 0 }, { status: 401 });

  return NextResponse.json(
    { unread: await countUnreadMessages() },
    { headers: { "cache-control": "no-store" } },
  );
}
