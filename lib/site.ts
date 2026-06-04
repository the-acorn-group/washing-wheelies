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
    Surrey: ["Guildford", "Woking", "Farnham", "Camberley", "Aldershot", "Godalming", "Cranleigh"],
  } as const,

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
        "Honestly the best thing we've subscribed to all year. Bins look like they did the day they were delivered.",
      author: "Hannah K",
      area: "Reading, RG4",
      stars: 5,
    },
    {
      quote:
        "Reliable, friendly, and the bins genuinely don't smell anymore. The kids stopped complaining about taking them out.",
      author: "Marcus T",
      area: "Farnham, GU9",
      stars: 5,
    },
    {
      quote:
        "We use them across three of our pub sites. Punctual every time, paperwork is spotless for the EHO.",
      author: "Priya S",
      area: "Basingstoke, RG21",
      stars: 5,
    },
    {
      quote:
        "Booked the one-off after a freezer defrost disaster. They turned up next day. Saviours.",
      author: "Tom & Ellie",
      area: "Winchester, SO22",
      stars: 5,
    },
  ],

  faqs: [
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

export type TownEntry = {
  name: string;
  slug: string;
  county: CountyName;
  postcode: string;
};

export const allTowns: TownEntry[] = (
  Object.entries(site.towns) as [CountyName, readonly string[]][]
).flatMap(([county, towns]) =>
  towns.map((name) => ({
    name,
    slug: name.toLowerCase().replace(/\s+/g, "-"),
    county,
    postcode: TOWN_POSTCODES[name] ?? "",
  })),
);

export function findTownBySlug(slug: string): TownEntry | undefined {
  return allTowns.find((t) => t.slug === slug);
}
