import { NextResponse, type NextRequest } from "next/server";
import { readDraftByToken, resumeStep, DRAFT_COOKIE } from "@/lib/booking-session";

// Landing point for the links in quote and abandoned-booking emails. Adopts
// the draft into this browser, which is what lets someone start a booking on a
// laptop and finish it from the email on their phone, then drops them at
// whichever step they'd reached.
//
// A Route Handler rather than a page: adopting the draft means setting the
// booking cookie, and only handlers and server actions may write cookies. Dead
// links (no token, or one that has expired) go to /book/expired, which carries
// the notice a page can still render.
//
// Links sent before the flow moved its state into a draft won't have a token
// and land on that notice, which is the intended behaviour.
const TTL_SECONDS = 30 * 24 * 60 * 60;

export async function GET(request: NextRequest) {
  const token = (request.nextUrl.searchParams.get("t") ?? "").trim();
  const draft = token ? await readDraftByToken(token) : null;

  if (!draft) {
    return NextResponse.redirect(new URL("/book/expired", request.url));
  }

  const response = NextResponse.redirect(new URL(resumeStep(draft.state).href, request.url));
  response.cookies.set(DRAFT_COOKIE, draft.token, {
    path: "/book",
    maxAge: TTL_SECONDS,
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
