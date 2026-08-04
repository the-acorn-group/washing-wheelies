import { MONTHLY_DISTRICTS } from "./site";

// Postcode-prefix fallback used only when postcodes.io is unreachable.
// Broad strokes covering the postcode areas that fall within our serviced
// districts (RG/SL Berks, GU/SO/SP/PO/BH Hants, GU/KT/RH/TW Surrey).
const COVERED_PREFIXES = [
  "RG", "SL",                     // Berkshire
  "SO", "SP", "PO", "BH", "GU",   // Hampshire (GU also Surrey)
  "KT", "RH", "TW",               // Surrey
];

/**
 * Council → bin-day finder URL. Used to link the customer to their council's
 * official tool from the coverage card. Keys must match postcodes.io's
 * `admin_district` strings exactly. Update if a URL stops working.
 */
const COUNCIL_BIN_URLS: Record<string, string> = {
  // Berkshire
  Reading: "https://www.reading.gov.uk/bin-calendar/",
  // www. host is WAF-blocked; the apex domain serves the lookup.
  "West Berkshire": "https://westberks.gov.uk/binday",
  Wokingham: "https://www.wokingham.gov.uk/rubbish-and-recycling/waste-collection/find-your-bin-collection-day",
  "Bracknell Forest": "https://www.bracknell-forest.gov.uk/bins-and-recycling/find-your-collection-day",
  Slough: "https://www.slough.gov.uk/binday",
  "Windsor and Maidenhead": "https://www.rbwm.gov.uk/environment-and-waste/recycling-and-rubbish/find-your-bin-collection-day",
  // Hampshire
  "Basingstoke and Deane": "https://www.basingstoke.gov.uk/bincollections",
  "East Hampshire": "https://www.easthants.gov.uk/bin-collections/find-your-bin-calendar",
  Eastleigh: "https://www.eastleigh.gov.uk/waste-bins-and-recycling/collection-dates",
  Fareham: "https://www.fareham.gov.uk/housing/bins.aspx",
  Gosport: "https://www.gosport.gov.uk/article/871/Refuse-and-Recycling-collection-day-search",
  Hart: "https://www.hart.gov.uk/waste-and-recycling/when-my-bin-day",
  Havant: "https://www.havant.gov.uk/bin-collections",
  "New Forest": "https://www.newforest.gov.uk/findyourcollection",
  Rushmoor: "https://www.rushmoor.gov.uk/recycling-rubbish-and-environment/bins-and-recycling/bin-collection-day-finder/",
  "Test Valley": "https://www.testvalley.gov.uk/wasteandrecycling/when-are-my-bins-collected",
  Winchester: "https://www.winchester.gov.uk/bin-calendar",
  // Surrey
  Elmbridge: "https://www.elmbridge.gov.uk/bins-waste-and-recycling/bins-waste-and-recycling/bin-collection-days",
  "Epsom and Ewell": "https://www.epsom-ewell.gov.uk/residents/recycling-and-waste/waste-collections-today",
  Guildford: "https://www.guildford.gov.uk/bincollectiondays",
  "Mole Valley": "https://www.molevalley.gov.uk/waste-recycling/calendar-collection-day/",
  "Reigate and Banstead": "https://www.reigate-banstead.gov.uk/info/20162/household_bin_collections/850/check_your_bin_collection_dates",
  Runnymede: "https://www.runnymede.gov.uk/homepage/150/check-your-bin-collection-day",
  Spelthorne: "https://www.spelthorne.gov.uk/rubbish-and-recycling",
  "Surrey Heath": "https://www.surreyheath.gov.uk/bins-recycling-and-waste/bin-and-collection-information",
  Tandridge: "https://www.tandridge.gov.uk/checkmybinday",
  Waverley: "https://www.waverley.gov.uk/bins-garden-waste-and-recycling/check-your-bin-collection-day",
  Woking: "https://www.woking.gov.uk/bins-waste-recycling/bin-collections/find-your-bin-collection-day",
};

export type CoverageResult =
  | { kind: "invalid"; postcode: string }
  | {
      kind: "covered" | "uncovered";
      postcode: string;
      district: string;
      region: string;
      councilUrl: string | null;
      /** True when the every-4-weeks round runs here (see MONTHLY_DISTRICTS). */
      monthly: boolean;
    };

export function normalisePostcode(raw: string) {
  return raw.toUpperCase().replace(/\s+/g, " ").trim();
}

function prefixOf(postcode: string) {
  return postcode.replace(/\s+/g, "").match(/^[A-Z]{1,2}/)?.[0] ?? "";
}

// Outward-code approximation of MONTHLY_DISTRICTS (Runnymede, Elmbridge,
// Woking, Spelthorne): KT and TW around home base, plus Woking's GU21–GU24.
function monthlyFallback(postcode: string) {
  const outward = postcode.replace(/\s+/g, "").match(/^[A-Z]{1,2}\d{1,2}/)?.[0] ?? "";
  const prefix = prefixOf(postcode);
  return prefix === "KT" || prefix === "TW" || /^GU2[1-4]$/.test(outward);
}

function fallback(postcode: string): CoverageResult {
  const normalised = normalisePostcode(postcode);
  const prefix = prefixOf(normalised);
  const covered = COVERED_PREFIXES.includes(prefix);
  return {
    kind: covered ? "covered" : "uncovered",
    postcode: normalised,
    district: "",
    region: "",
    councilUrl: null,
    monthly: covered && monthlyFallback(normalised),
  };
}

/**
 * Look up a UK postcode via postcodes.io and decide if we cover it.
 * Returns null for empty input. Falls back to a prefix check if the API
 * is unreachable so the booking flow still works during outages.
 */
export async function checkCoverage(raw: string): Promise<CoverageResult | null> {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let res: Response;
  try {
    res = await fetch(
      `https://api.postcodes.io/postcodes/${encodeURIComponent(trimmed)}`,
      {
        signal: AbortSignal.timeout(3000),
        // Cloudflare's equivalent of Next's `next: { revalidate }` — the edge
        // caches the subrequest, so repeat lookups of the same postcode don't
        // hit postcodes.io. Ignored outside a deployed Worker.
        cf: { cacheTtl: 60 * 60 * 24 * 30, cacheEverything: true },
      },
    );
  } catch (err) {
    console.warn("[postcode] lookup failed, using prefix fallback", err);
    return fallback(trimmed);
  }

  if (res.status === 404) {
    return { kind: "invalid", postcode: normalisePostcode(trimmed) };
  }
  if (!res.ok) {
    console.warn("[postcode] non-ok response, using prefix fallback", res.status);
    return fallback(trimmed);
  }

  const body = (await res.json()) as {
    result: {
      postcode: string;
      admin_district: string | null;
      region: string | null;
    };
  };

  const postcode = body.result.postcode;
  const district = body.result.admin_district ?? "";
  // Primary coverage check: do we have this council in our list?
  // (Same list as COUNCIL_BIN_URLS — adding/removing a council updates both.)
  const covered = district in COUNCIL_BIN_URLS;
  return {
    kind: covered ? "covered" : "uncovered",
    postcode,
    district,
    region: body.result.region ?? "",
    councilUrl: COUNCIL_BIN_URLS[district] ?? null,
    monthly: covered && (MONTHLY_DISTRICTS as readonly string[]).includes(district),
  };
}
