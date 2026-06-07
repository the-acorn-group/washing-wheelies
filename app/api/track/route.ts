import { NextResponse, type NextRequest } from "next/server";
import { consumeRateLimit } from "@/lib/rate-limit";
import { storeFunnelEvent } from "@/lib/lead-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  const ua = req.headers.get("user-agent") ?? "unknown";

  const limited = consumeRateLimit(`api-track:${ip}`, { max: 40, windowMs: 5 * 60_000 });
  if (!limited.allowed) return new NextResponse("Too many requests", { status: 429 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return new NextResponse("Invalid payload", { status: 400 });
  }

  const event = typeof (body as { event?: unknown }).event === "string"
    ? (body as { event: string }).event.trim()
    : "";
  const metadata = (body as { metadata?: unknown }).metadata;

  if (!event || event.length > 120) {
    return new NextResponse("Invalid event", { status: 400 });
  }

  await storeFunnelEvent({
    event,
    sourceIp: ip,
    userAgent: ua,
    metadata: typeof metadata === "object" && metadata ? (metadata as Record<string, unknown>) : {},
  });

  return NextResponse.json({ ok: true });
}
