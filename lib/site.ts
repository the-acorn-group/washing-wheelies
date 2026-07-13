export const site = {
  name: "Washing Wheelies",
  url: "https://www.washingwheelies.co.uk",
  tagline: "Spotless bins. Doorstep service. Berkshire, Hampshire & Surrey.",
  shortTagline: "Doorstep wheelie-bin cleaning",
  phone: "01932 798 995",
  phoneHref: "tel:01932 798 995",
  email: "hello@washingwheelies.co.uk",
  emailHref: "mailto:hello@washingwheelies.co.uk",
  bookingHref: "#book",
  hours: "Mon–Sat · 7am–6pm",
  established: 2024,

  counties: ["Berkshire", "Hampshire", "Surrey"] as const,

  towns: {
    Berkshire: ["Reading", "Newbury", "Wokingham", "Bracknell", "Maidenhead", "Windsor", "Sandhurst"],
    Hampshire: ["Basingstoke", "Winchester", "Andover", "Alton", "Fleet", "Farnborough", "Tadley"],
    Surrey: [
      "Chertsey",
      "Weybridge",
      "Addlestone",
      "New Haw",
      "Byfleet",
      "Woking",
      "Shepperton",
      "Sunbury",
      "Guildford",
      "Farnham",
      "Camberley",
      "Aldershot",
      "Godalming",
      "Cranleigh",
    ],
  } as const,

  // The regular every-4-weeks round only runs near home base; everywhere else
  // we sell one-off cleans. See MONTHLY_DISTRICTS / MONTHLY_TOWNS below.
  monthlyAreaLabel:
    "Chertsey, Weybridge, Addlestone, New Haw, Byfleet, Woking, Shepperton and Sunbury",

  pricing: {
    perBin: 5,
    cadence: "every 4 weeks",
    maxBins: 4,
    tiers: [
      { bins: 1, price: 5 },
      { bins: 2, price: 10 },
      { bins: 3, price: 15 },
      { bins: 4, price: 20 },
    ],
  },

  reviews: [
    {
      quote:
        "Fantastic service! My bins were left spotless and smelling fresh. Quick, reliable, and super convenient — highly recommend!",
      author: "Elliot Westlake",
      source: "Facebook",
      stars: 5,
    },
    {
      quote:
        "Have used these guys a few times & can't fault the service. Reasonably priced & hassle free. Didn't know it was possible for our bins to actually smell good! Highly recommend.",
      author: "Holly Booth",
      source: "Facebook",
      stars: 5,
    },
    {
      quote: "Brilliant service, would highly recommend to anyone.",
      author: "Josh Parker",
      source: "Facebook",
      stars: 5,
    },
  ],

  faqs: [
    {
      q: "Do you come every 4 weeks everywhere?",
      a: "Our regular every-4-weeks round covers Chertsey, Weybridge, Addlestone, New Haw, Byfleet, Woking, Shepperton, Sunbury and the surrounding areas. Everywhere else in Berkshire, Hampshire and Surrey we offer one-off cleans at the same £5 per bin — pop your postcode in and we'll show you what's available.",
    },
    {
      q: "Do I need to be home?",
      a: "Nope. Just leave your bins out on collection day as usual. We'll clean them once they've been emptied and pop them back on your drive.",
    },
    {
      q: "What if my bins are missed by the council?",
      a: "We'll come back free of charge on your next scheduled clean. We text you when we're on the way so nothing gets missed twice.",
    },
    {
      q: "Is it eco-friendly?",
      a: "Yes. We use closed-loop water recovery, biodegradable detergent and a low-emission van. No dirty runoff hits your drive or the drains.",
    },
    {
      q: "How do I pay?",
      a: "Direct debit for subscriptions, contactless on the day for one-offs. No cash, no hassle.",
    },
  ],
} as const;

export type Site = typeof site;
export type CountyName = (typeof site.counties)[number];

/** Primary postcode area per town — used in landing-page copy and form placeholders. */
const TOWN_POSTCODES: Record<string, string> = {
  Chertsey: "KT16",
  Weybridge: "KT13",
  Addlestone: "KT15",
  "New Haw": "KT15",
  Byfleet: "KT14",
  Shepperton: "TW17",
  Sunbury: "TW16",
  Reading: "RG",
  Newbury: "RG14",
  Wokingham: "RG40",
  Bracknell: "RG12",
  Maidenhead: "SL6",
  Windsor: "SL4",
  Sandhurst: "GU47",
  Basingstoke: "RG21",
  Winchester: "SO22",
  Andover: "SP10",
  Alton: "GU34",
  Fleet: "GU51",
  Farnborough: "GU14",
  Tadley: "RG26",
  Guildford: "GU1",
  Woking: "GU21",
  Farnham: "GU9",
  Camberley: "GU15",
  Aldershot: "GU11",
  Godalming: "GU7",
  Cranleigh: "GU6",
};

/**
 * Councils where the regular every-4-weeks round runs. Postcode lookups
 * resolve to a council district (postcodes.io `admin_district`), so this is
 * the source of truth for "monthly available" during booking. Everywhere else
 * we cover is one-off cleans only.
 */
export const MONTHLY_DISTRICTS = ["Runnymede", "Elmbridge", "Woking", "Spelthorne"] as const;

/** Towns (from site.towns) that sit inside MONTHLY_DISTRICTS. */
const MONTHLY_TOWNS = new Set([
  "Chertsey",
  "Weybridge",
  "Addlestone",
  "New Haw",
  "Byfleet",
  "Woking",
  "Shepperton",
  "Sunbury",
]);

export type TownEntry = {
  name: string;
  slug: string;
  county: CountyName;
  postcode: string;
  monthly: boolean;
};

export const allTowns: TownEntry[] = (
  Object.entries(site.towns) as [CountyName, readonly string[]][]
).flatMap(([county, towns]) =>
  towns.map((name) => ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    county,
    postcode: TOWN_POSTCODES[name] ?? "",
    monthly: MONTHLY_TOWNS.has(name),
  })),
);

export function findTownBySlug(slug: string): TownEntry | undefined {
  return allTowns.find((t) => t.slug === slug);
}
