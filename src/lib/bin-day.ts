// EXPERIMENTAL: live bin-collection-day lookup against council back-ends,
// adapted from the UKBinCollectionData scrapers. Each adapter talks to the
// council's own public lookup (the same endpoints their "find your bin day"
// pages use), so any council redesign can break it — every caller must treat
// failure as "fall back to asking the customer". Supported: Reading (official
// JSON API), Runnymede (Jadu widget), Spelthorne (AchieveForms), Woking
// (Whitespace portal). Elmbridge needs a UPRN with no address search, so it
// stays manual.

export type BinDayAddress = { id: string; label: string };
export type BinDayCollection = { type: string; date: string };
export type BinDayResult = {
  /** Weekday of the next general-waste collection, e.g. "Thursday". */
  day: string;
  collections: BinDayCollection[];
};

const TIMEOUT_MS = 8000;
const UA = "Mozilla/5.0 (compatible; WashingWheelies/1.0)";

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

type Adapter = {
  findAddresses(postcode: string): Promise<BinDayAddress[]>;
  findBinDay(postcode: string, addressId: string): Promise<BinDayResult | null>;
};

export function binDayLookupSupported(district: string): boolean {
  return district in ADAPTERS;
}

// Council answers are cached in the Workers Cache API so revisiting the
// booking step never refetches: address lists rarely change, schedules only
// shift around bank holidays. This replaces Next's unstable_cache; the
// important property carries over — the adapter throws before we get to
// cache.put(), so failures are never cached and a council blip never sticks.

// `caches.default` is a Workers extension; the DOM's CacheStorage type in the
// standard lib doesn't know about it.
const workerCache = (caches as unknown as { default: Cache }).default;

async function cached<T>(
  namespace: string,
  key: string,
  ttlSeconds: number,
  fn: () => Promise<T>,
): Promise<T> {
  // The Cache API keys on a Request, so build a synthetic URL. The host is
  // never resolved — it only has to be stable and unique per lookup.
  const cacheKey = new Request(
    `https://bin-day.internal/${namespace}/${encodeURIComponent(key)}`,
  );

  try {
    const hit = await workerCache.match(cacheKey);
    if (hit) return (await hit.json()) as T;
  } catch {
    // No cache available (e.g. outside workerd) — fall through and just fetch.
  }

  const value = await fn();

  try {
    await workerCache.put(
      cacheKey,
      new Response(JSON.stringify(value), {
        headers: {
          "content-type": "application/json",
          "cache-control": `max-age=${ttlSeconds}`,
        },
      }),
    );
  } catch {
    // Caching is best-effort; a failure here must not fail the lookup.
  }

  return value;
}

const cachedAddresses = (district: string, postcode: string) =>
  cached("addresses", `${district}:${postcode}`, 60 * 60 * 24, () =>
    ADAPTERS[district].findAddresses(postcode),
  );

const cachedBinDay = (district: string, postcode: string, addressId: string) =>
  cached("day", `${district}:${postcode}:${addressId}`, 60 * 60 * 6, () =>
    ADAPTERS[district].findBinDay(postcode, addressId),
  );

export async function findBinDayAddresses(
  district: string,
  postcode: string,
): Promise<BinDayAddress[] | null> {
  if (!(district in ADAPTERS)) return null;
  try {
    return await cachedAddresses(district, postcode);
  } catch (err) {
    console.warn(`[bin-day] ${district} address lookup failed`, err);
    return null;
  }
}

export async function findBinDay(
  district: string,
  postcode: string,
  addressId: string,
): Promise<BinDayResult | null> {
  if (!(district in ADAPTERS)) return null;
  try {
    return await cachedBinDay(district, postcode, addressId);
  } catch (err) {
    console.warn(`[bin-day] ${district} day lookup failed`, err);
    return null;
  }
}

// --- shared helpers ---------------------------------------------------------

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

// GET with a couple of retries for transient failures (network errors and 5xx),
// so a momentary council-side blip doesn't drop the lookup to the manual field.
// Real breakages (parse errors, 404s, changed markup) still surface immediately.
async function get(
  url: string,
  headers: Record<string, string> = {},
  attempts = 2,
): Promise<Response> {
  let lastErr: unknown;
  for (let i = 0; i <= attempts; i++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": UA, ...headers },
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
      if (res.status >= 500 && i < attempts) {
        await delay(250 * (i + 1));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (i < attempts) {
        await delay(250 * (i + 1));
        continue;
      }
    }
  }
  throw lastErr;
}

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase())
    .replace(/\bNhs\b/g, "NHS")
    .replace(/\b([A-Za-z]{1,2}\d[A-Za-z0-9]?) ?(\d[A-Za-z]{2})\b/g, (m) =>
      m.toUpperCase(),
    );
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function weekdayOf(date: Date): string {
  return WEEKDAY_NAMES[date.getUTCDay()];
}

/** Weekday of the collection whose type looks like general waste, else the first. */
function pickDay(
  collections: { type: string; weekday: string }[],
): string {
  const general = collections.find((c) =>
    /domestic|rubbish|refuse|general/i.test(c.type),
  );
  return (general ?? collections[0])?.weekday ?? "";
}

// --- Reading (official JSON API) -------------------------------------------

const reading: Adapter = {
  async findAddresses(postcode) {
    const res = await get(
      `https://api.reading.gov.uk/rbc/getaddresses/${encodeURIComponent(postcode)}`,
    );
    if (!res.ok) throw new Error(`addresses ${res.status}`);
    const body = (await res.json()) as {
      Addresses?: { SiteShortAddress: string; AccountSiteUprn: string }[];
    };
    return (body.Addresses ?? []).map((a) => ({
      id: a.AccountSiteUprn,
      label: titleCase(a.SiteShortAddress),
    }));
  },

  async findBinDay(_postcode, uprn) {
    if (!/^\d+$/.test(uprn)) return null;
    const res = await get(`https://api.reading.gov.uk/api/collections/${uprn}`);
    if (!res.ok) throw new Error(`collections ${res.status}`);
    const body = (await res.json()) as {
      collections?: { service: string; day: string; date: string }[];
    };
    const collections = (body.collections ?? []).map((c) => ({
      type: c.service.replace(" Collection Service", ""),
      weekday: c.day,
      date: c.date.split(" ")[0] ?? "",
    }));
    if (!collections.length) return null;
    return { day: pickDay(collections), collections };
  },
};

// --- Runnymede (Jadu bin-collection widget) ---------------------------------

const RUNNYMEDE_URL =
  "https://www.runnymede.gov.uk/homepage/150/check-your-bin-collection-day";
const RUNNYMEDE_HEADERS = {
  Origin: "https://www.runnymede.gov.uk",
  Referer: "https://www.runnymede.gov.uk",
};

const runnymede: Adapter = {
  async findAddresses(postcode) {
    const res = await get(
      `${RUNNYMEDE_URL}?postcode=${encodeURIComponent(postcode)}`,
      RUNNYMEDE_HEADERS,
    );
    if (!res.ok) throw new Error(`addresses ${res.status}`);
    const html = await res.text();
    const widget = html.slice(html.indexOf("widget-bin-collection"));
    return [...widget.matchAll(/<option\s+value="(\d+)"[^>]*>([\s\S]*?)<\/option>/g)].map(
      (m) => ({ id: m[1], label: stripTags(m[2]) }),
    );
  },

  async findBinDay(_postcode, uprn) {
    if (!/^\d+$/.test(uprn)) return null;
    const res = await get(`${RUNNYMEDE_URL}?address=${uprn}`, RUNNYMEDE_HEADERS);
    if (!res.ok) throw new Error(`collections ${res.status}`);
    const html = await res.text();
    const widget = html.slice(html.indexOf("widget-bin-collection"));
    // Rows are <td>{bin type}</td><td>Thursday, 23 July 2026</td>.
    const collections = [
      ...widget.matchAll(/<tr[^>]*>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>/g),
    ]
      .map((m) => {
        const type = stripTags(m[1]);
        const dateText = stripTags(m[2]);
        const weekday = dateText.split(",")[0]?.trim() ?? "";
        return { type, weekday, date: dateText };
      })
      .filter((c) => WEEKDAY_NAMES.includes(c.weekday));
    if (!collections.length) return null;
    return { day: pickDay(collections), collections };
  },
};

// --- Spelthorne (AchieveForms API broker) -----------------------------------

const SPELTHORNE_BASE = "https://spelthorne-self.achieveservice.com";
const SPELTHORNE_SESSION_URL = `${SPELTHORNE_BASE}/authapi/isauthenticated?uri=https%253A%252F%252Fspelthorne-self.achieveservice.com%252Fen%252FAchieveForms%252F%253Fmode%253Dfill%2526consentMessage%253Dyes%2526form_uri%253Dsandbox-publish%253A%252F%252FAF-Process-8d0df9d6-6bd0-487e-bbfe-38815dcc780d%252FAF-Stage-bce7fc80-bcd7-45f1-bf55-a76d38dbebba%252Fdefinition.json%2526process%253D1%2526process_uri%253Dsandbox-processes%253A%252F%252FAF-Process-8d0df9d6-6bd0-487e-bbfe-38815dcc780d%2526process_id%253DAF-Process-8d0df9d6-6bd0-487e-bbfe-38815dcc780d%2526noLoginPrompt%253D1&hostname=spelthorne-self.achieveservice.com&withCredentials=true`;

type SpelthorneSession = { sid: string; cookies: string };

async function spelthorneSession(): Promise<SpelthorneSession> {
  const res = await get(SPELTHORNE_SESSION_URL, {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
  });
  if (!res.ok) throw new Error(`session ${res.status}`);
  const cookies = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const sid = ((await res.json()) as { "auth-session"?: string })["auth-session"];
  if (!sid) throw new Error("no session id");
  return { sid, cookies };
}

async function spelthorneLookup(
  session: SpelthorneSession,
  id: string,
  noRetry: string,
  formValues?: Record<string, Record<string, { value: string }>>,
): Promise<Record<string, Record<string, string>>> {
  const params = new URLSearchParams({
    id,
    repeat_against: "",
    noRetry,
    getOnlyTokens: "undefined",
    log_id: "",
    app_name: "AF-Renderer::Self",
    _: String(Date.now()),
    sid: session.sid,
  });
  const res = await fetch(`${SPELTHORNE_BASE}/apibroker/runLookup?${params}`, {
    method: "POST",
    headers: {
      "User-Agent": UA,
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      Referer: `${SPELTHORNE_BASE}/fillform/?iframe_id=fillform-frame-1&db_id=`,
      Cookie: session.cookies,
    },
    body: formValues ? JSON.stringify({ formValues }) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`lookup ${id} ${res.status}`);
  const body = (await res.json()) as {
    integration?: { transformed?: { rows_data?: Record<string, Record<string, string>> } };
  };
  return body.integration?.transformed?.rows_data ?? {};
}

const SPELTHORNE_TYPES: Record<string, string> = {
  Ref: "Rubbish",
  Rec: "Recycling & food",
  Gw: "Garden waste",
};

const spelthorne: Adapter = {
  async findAddresses(postcode) {
    const session = await spelthorneSession();
    const rows = await spelthorneLookup(session, "59b4477d6d84e", "false", {
      "Property details": { postalcode: { value: postcode } },
    });
    return Object.values(rows)
      .filter((r) => r.display && r.value)
      .map((r) => ({ id: r.value, label: titleCase(r.display) }));
  },

  async findBinDay(_postcode, uprn) {
    if (!/^\d+$/.test(uprn)) return null;
    const session = await spelthorneSession();
    const tokenRows = await spelthorneLookup(session, "5f97e6e09fedd", "true");
    const token = tokenRows["0"]?.tokenString;
    if (!token) throw new Error("no token");
    const end = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
    const past = new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10);
    const rows = await spelthorneLookup(session, "66042a164c9a5", "true", {
      "Property details": {
        uprn1: { value: uprn },
        endDate: { value: end },
        last2Weeks: { value: past },
        token: { value: token },
      },
    });
    const schedule = rows["0"] ?? {};
    const collections: { type: string; weekday: string; date: string }[] = [];
    for (const [key, value] of Object.entries(schedule)) {
      if (!key.endsWith("NextCollection") || !value) continue;
      const date = new Date(`${value}T12:00:00Z`);
      if (Number.isNaN(date.getTime())) continue;
      const prefix = key.slice(0, -"NextCollection".length);
      collections.push({
        type: SPELTHORNE_TYPES[prefix] ?? prefix,
        weekday: weekdayOf(date),
        date: value,
      });
    }
    if (!collections.length) return null;
    return { day: pickDay(collections), collections };
  },
};

// --- Woking (Whitespace / Joint Waste Solutions portal) ---------------------

const WOKING_ROOT = "https://asjwsw-wrpwokingmunicipal-live.whitespacews.com/";

// The portal issues a per-session tracking token, so the address list and the
// calendar must be fetched inside one flow. Address ids are the portal's
// pIndex values, which are stable for a given postcode's result ordering.
async function wokingAddressPage(postcode: string): Promise<{
  cookies: string;
  addresses: { id: string; label: string; href: string }[];
}> {
  const res = await get(WOKING_ROOT);
  if (!res.ok) throw new Error(`portal ${res.status}`);
  const cookies = res.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const html = await res.text();
  const menu = html.slice(html.indexOf("menu-content"));
  const first = menu.match(/<a[^>]*href="([^"]+)"/)?.[1];
  if (!first) throw new Error("no portal link");
  const [path, query] = first.split("?");
  const parts = (query ?? "").split("&");
  const addrUrl = `${path}/mop.php?${parts[1]}&${parts[0]}&seq=2`;

  const addrRes = await fetch(new URL(addrUrl, WOKING_ROOT), {
    method: "POST",
    headers: {
      "User-Agent": UA,
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: WOKING_ROOT.slice(0, -1),
      Referer: WOKING_ROOT,
      Cookie: cookies,
    },
    body: new URLSearchParams({
      address_name_number: "",
      address_street: "",
      street_town: "",
      address_postcode: postcode,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!addrRes.ok) throw new Error(`addresses ${addrRes.status}`);
  const addrHtml = await addrRes.text();
  const list = addrHtml.slice(addrHtml.indexOf("property_list"));
  const addresses = [
    ...list.matchAll(/<a[^>]*href="(mop\.php[^"]*pIndex=(\d+)[^"]*)"[^>]*>([\s\S]*?)<\/a>/g),
  ].map((m) => ({ href: m[1], id: m[2], label: stripTags(m[3]) }));
  return { cookies, addresses };
}

const woking: Adapter = {
  async findAddresses(postcode) {
    const { addresses } = await wokingAddressPage(postcode);
    return addresses.map(({ id, label }) => ({ id, label: titleCase(label) }));
  },

  async findBinDay(postcode, addressId) {
    const { cookies, addresses } = await wokingAddressPage(postcode);
    const chosen = addresses.find((a) => a.id === addressId);
    if (!chosen) return null;
    const res = await get(new URL(chosen.href, WOKING_ROOT).toString(), {
      Cookie: cookies,
      Referer: WOKING_ROOT,
    });
    if (!res.ok) throw new Error(`calendar ${res.status}`);
    const html = await res.text();
    // Each collection is its own "collection_list main" comment-delimited
    // section holding one date + one bin type (the markup's <u1> elements
    // never close, so the comments are the only reliable boundaries).
    const collections: { type: string; weekday: string; date: string }[] = [];
    for (const section of html.matchAll(
      /<!-- start collection_list main -->([\s\S]*?)<!-- end collection_list main -->/g,
    )) {
      const items = section[1]
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<[^>]*>/g, "\n")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const m = items[0]?.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      if (!m || !items[1]) continue;
      const date = new Date(Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
      collections.push({ type: items[1], weekday: weekdayOf(date), date: items[0] });
    }
    if (!collections.length) return null;
    return { day: pickDay(collections), collections };
  },
};

const ADAPTERS: Record<string, Adapter> = {
  Reading: reading,
  Runnymede: runnymede,
  Spelthorne: spelthorne,
  Woking: woking,
};

// --- Health check -----------------------------------------------------------
// A known-good postcode per council, used to probe each adapter end-to-end.
// If a lookup that should return an address + a weekday stops doing so, the
// council likely changed their site and the adapter needs fixing.
const COUNCIL_PROBES: Record<string, string> = {
  Reading: "RG30 2RT",
  Runnymede: "KT16 9EH",
  Spelthorne: "TW18 2PR",
  Woking: "GU21 4JY",
};

export type AdapterHealth = {
  district: string;
  ok: boolean;
  day?: string;
  addresses?: number;
  error?: string;
};

// Exercise every adapter live (bypassing the cache): find addresses for the
// probe postcode, then a collection day for the first one. Powers the health
// route / monitoring cron.
export async function probeBinDayAdapters(): Promise<AdapterHealth[]> {
  return Promise.all(
    Object.keys(ADAPTERS).map(async (district): Promise<AdapterHealth> => {
      const postcode = COUNCIL_PROBES[district];
      try {
        if (!postcode) throw new Error("no probe postcode configured");
        const addresses = await ADAPTERS[district].findAddresses(postcode);
        if (!addresses.length) throw new Error("no addresses returned");
        // Try the first few addresses: the top result can be a commercial
        // property with no domestic collection, which isn't a broken adapter.
        let day = "";
        for (const address of addresses.slice(0, 3)) {
          const result = await ADAPTERS[district].findBinDay(postcode, address.id);
          if (result?.day) {
            day = result.day;
            break;
          }
        }
        if (!day) throw new Error("no collection day from the first addresses");
        return { district, ok: true, day, addresses: addresses.length };
      } catch (err) {
        return {
          district,
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }),
  );
}
