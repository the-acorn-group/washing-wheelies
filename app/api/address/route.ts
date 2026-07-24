import { NextRequest, NextResponse } from "next/server";
import { addressLookupConfigured, lookupAddresses } from "@/lib/address";

// Powers the "find my address" assist on the booking details step. Returns an
// empty list (never an error) whenever lookup is off or fails, so the form
// quietly falls back to the manual address field.
export async function GET(request: NextRequest) {
  const postcode = (request.nextUrl.searchParams.get("postcode") ?? "").trim();
  if (!addressLookupConfigured() || !postcode || postcode.length > 10) {
    return NextResponse.json({ addresses: [] });
  }
  const addresses = await lookupAddresses(postcode);
  return NextResponse.json({ addresses });
}
