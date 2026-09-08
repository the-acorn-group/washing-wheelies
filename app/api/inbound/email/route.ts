import { NextResponse, type NextRequest } from "next/server";
import { handleInboundEmail } from "@/lib/inbound";

// Resend posts here when a customer replies to a message (see lib/inbound.ts).
// Authentication is the webhook signature, checked against
// RESEND_WEBHOOK_SECRET, so there's no session and no CRON_SECRET involved.
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  // The raw body, unparsed: the signature covers these exact bytes.
  const payload = await request.text();
  const { status, reason } = await handleInboundEmail(payload, request.headers);
  return NextResponse.json({ ok: status === 200, reason }, { status });
}
