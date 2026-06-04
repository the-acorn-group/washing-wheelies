import "server-only";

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
  Reading: "https://www.reading.gov.uk/bins-and-recycling/check-your-bin-day/",
  "West Berkshire": "https://www.westberks.gov.uk/find-your-bin-collection-day",
  Wokingham: "https://www.wokingham.gov.uk/bins-rubbish-recycling",
  "Bracknell Forest": "https://www.bracknell-forest.gov.uk/bins-rubbish-and-recycling",
  Slough: "https://www.slough.gov.uk/bin-collection-days",
  "Windsor and Maidenhead": "https://www.rbwm.gov.uk/home/rubbish-and-recycling",
  // Hampshire
  "Basingstoke and Deane": "https://www.basingstoke.gov.uk/bin-collection-day",
  "East Hampshire": "https://www.easthants.gov.uk/bins-and-waste",
  Eastleigh: "https://www.eastleigh.gov.uk/recycling-bins-and-waste",
  Fareham: "https://www.fareham.gov.uk/wasteandrecycling/",
  Gosport: "https://www.gosport.gov.uk/bin-and-recycling-collections/",
  Hart: "https://www.hart.gov.uk/recycling-and-rubbish",
  Havant: "https://www.havant.gov.uk/rubbish-and-recycling",
  "New Forest": "https://www.newforest.gov.uk/article/1395/Check-your-bin-day",
  Rushmoor: "https://www.rushmoor.gov.uk/recycling-rubbish-and-waste/bin-collection-days",
  "Test Valley": "https://www.testvalley.gov.uk/waste-and-recycling",
  Winchester: "https://www.winchester.gov.uk/find-your-bin-collection-day",
  // Surrey
  Elmbridge: "https://www.elmbridge.gov.uk/bins-and-recycling",
  "Epsom and Ewell": "https://www.epsom-ewell.gov.uk/residents/recycling-rubbish-and-waste",
  Guildford: "https://www.guildford.gov.uk/bincollections",
  "Mole Valley": "https://my.molevalley.gov.uk/service/Bin_collections",
  "Reigate and Banstead": "https://www.reigate-banstead.gov.uk/info/20055/recycling_and_rubbish",
  Runnymede: "https://www.runnymede.gov.uk/bins-and-recycling",
  Spelthorne: "https://www.spelthorne.gov.uk/article/3415/Find-Your-Collection-Day",
  "Surrey Heath": "https://www.surreyheath.gov.uk/residents/bins-recycling-and-waste",
  Tandridge: "https://www.tandridge.gov.uk/Recycling-rubbish-and-waste",
  Waverley: "https://waverley.gov.uk/Services/Rubbish-recycling-and-environment",
  Woking: "https://www.woking.gov.uk/bin-collections",
};

export type CoverageResult =
  | { kind: "invalid"; postcode: string }
  | {
      kind: "covered" | "uncovered";
      postcode: string;
      district: string;
      region: string;
      councilUrl: string | null;
    };

export function normalisePostcode(raw: string) {
  return raw.toUpperCase().replace(/\s+/g, " ").trim();
}

function prefixOf(postcode: string) {
  return postcode.replace(/\s+/g, "").match(/^[A-Z]{1,2}/)?.[0] ?? "";
}

function fallback(postcode: string): CoverageResult {
  const normalised = normalisePostcode(postcode);
  const prefix = prefixOf(normalised);
  return {
    kind: COVERED_PREFIXES.includes(prefix) ? "covered" : "uncovered",
    postcode: normalised,
    district: "",
    region: "",
    councilUrl: null,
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
        next: { revalidate: 60 * 60 * 24 * 30 },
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
  };
}
