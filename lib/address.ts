import "server-only";

// Postcode → address lookup for the details step, backed by the Ordnance
// Survey Places API. Env-gated: without OS_PLACES_KEY the whole thing is a
// no-op and the booking form falls back to a plain address text field, exactly
// as before. (postcodes.io, used for coverage, only returns postcode centroids
// — it can't list the addresses within a postcode, hence a second provider.)

export type AddressOption = { id: string; label: string };

const KEY = process.env.OS_PLACES_KEY;

export function addressLookupConfigured(): boolean {
  return Boolean(KEY);
}

function titleCaseAddress(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    // Uppercase the outward+inward postcode at the end (e.g. "Rg1 1Aa").
    .replace(/\b([a-z]{1,2}\d[a-z0-9]?) ?(\d[a-z]{2})\b/gi, (m) => m.toUpperCase());
}

export async function lookupAddresses(postcode: string): Promise<AddressOption[]> {
  if (!KEY) return [];
  const pc = postcode.trim();
  if (!pc) return [];

  let res: Response;
  try {
    res = await fetch(
      `https://api.os.uk/search/places/v1/postcode?postcode=${encodeURIComponent(pc)}&maxresults=100&key=${KEY}`,
      { signal: AbortSignal.timeout(5000), cache: "no-store" },
    );
  } catch (err) {
    console.warn("[address] lookup failed", err);
    return [];
  }
  if (!res.ok) {
    console.warn("[address] non-ok response", res.status);
    return [];
  }

  const body = (await res.json()) as {
    results?: Array<{ DPA?: { UPRN: string; ADDRESS: string } }>;
  };

  const seen = new Set<string>();
  const out: AddressOption[] = [];
  for (const row of body.results ?? []) {
    const dpa = row.DPA;
    if (!dpa?.UPRN || !dpa.ADDRESS || seen.has(dpa.UPRN)) continue;
    seen.add(dpa.UPRN);
    out.push({ id: dpa.UPRN, label: titleCaseAddress(dpa.ADDRESS) });
  }
  return out;
}
