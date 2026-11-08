import { site, type TownEntry } from "./site";

const ORG_ID = `${site.url}#business`;
const RESIDENTIAL_SERVICE_ID = `${site.url}#service-residential`;
const COMMERCIAL_SERVICE_ID = `${site.url}/commercial#service-commercial`;

const areaServed = () =>
  site.counties.map((c) => ({ "@type": "AdministrativeArea", name: c }));

function localBusiness() {
  return {
    "@type": "CleaningService",
    "@id": ORG_ID,
    name: site.name,
    url: site.url,
    telephone: site.phone,
    email: site.email,
    description: site.tagline,
    priceRange: `£${site.pricing.monthly.tiers[0].price}–£${site.pricing.oneOff.tiers.at(-1)!.price}`,
    areaServed: areaServed(),
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: [
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday",
        ],
        opens: "07:00",
        closes: "18:00",
      },
    ],
  };
}

type Tier = { bins: number; price: number };

const monthlyOffer = (tier: Tier) => ({
  "@type": "Offer",
  name: `${tier.bins} bins, regular round`,
  description: `${tier.bins} bins cleaned ${site.pricing.cadence} on the regular round, ${site.pricing.monthly.perk}`,
  price: String(tier.price),
  priceCurrency: "GBP",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: tier.price,
    priceCurrency: "GBP",
    unitText: "per visit",
  },
  availability: "https://schema.org/InStock",
});

const oneOffOffer = (tier: Tier) => ({
  "@type": "Offer",
  name: `${tier.bins} bin${tier.bins === 1 ? "" : "s"}, one-off clean`,
  description: `${tier.bins} bin${tier.bins === 1 ? "" : "s"} cleaned in a single visit`,
  price: String(tier.price),
  priceCurrency: "GBP",
  priceSpecification: {
    "@type": "UnitPriceSpecification",
    price: tier.price,
    priceCurrency: "GBP",
    unitText: "per visit",
  },
  availability: "https://schema.org/InStock",
});

function residentialService() {
  return {
    "@type": "Service",
    "@id": RESIDENTIAL_SERVICE_ID,
    name: "Doorstep wheelie bin cleaning",
    serviceType: "Wheelie bin cleaning",
    provider: { "@id": ORG_ID },
    description:
      "Hot-pressure wheelie bin cleaning the same day as your council collection. Deodorise and sanitise. 100% water captured.",
    areaServed: areaServed(),
    offers: [
      ...site.pricing.monthly.tiers.map(monthlyOffer),
      ...site.pricing.oneOff.tiers.map(oneOffOffer),
    ],
  };
}

function commercialService() {
  return {
    "@type": "Service",
    "@id": COMMERCIAL_SERVICE_ID,
    name: "Commercial wheelie bin cleaning",
    serviceType: "Commercial bin cleaning",
    provider: { "@id": ORG_ID },
    description:
      "Scheduled commercial bin cleaning for pubs, restaurants, cafés, schools, care homes and offices. Handles 240L–1100L Eurobins and food caddies with EHO-ready paperwork.",
    areaServed: areaServed(),
  };
}

function faqPage() {
  return {
    "@type": "FAQPage",
    mainEntity: site.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
}

export function homePageGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [localBusiness(), residentialService(), faqPage()],
  };
}

/**
 * Town landing pages. Same business, but the Service is narrowed to the one
 * town and priced with the tiers that town can actually book, so the every-4-
 * weeks round isn't advertised in places we only do one-off cleans.
 */
export function townPageGraph(town: TownEntry) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      localBusiness(),
      {
        "@type": "Service",
        "@id": `${site.url}/areas/${town.slug}#service`,
        name: `Wheelie bin cleaning in ${town.name}`,
        serviceType: "Wheelie bin cleaning",
        provider: { "@id": ORG_ID },
        description: town.monthly
          ? `Doorstep wheelie bin cleaning in ${town.name}, ${town.county}, every 4 weeks on the day your council empties your bins, with a ${site.pricing.monthly.perk}.`
          : `One-off doorstep wheelie bin cleaning in ${town.name}, ${town.county}, hot pressure-washed inside and out on the day your council empties your bins.`,
        areaServed: {
          "@type": "City",
          name: town.name,
          containedInPlace: {
            "@type": "AdministrativeArea",
            name: town.county,
          },
        },
        offers: town.monthly
          ? site.pricing.monthly.tiers.map(monthlyOffer)
          : site.pricing.oneOff.tiers.map(oneOffOffer),
      },
    ],
  };
}

export function commercialPageGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [localBusiness(), commercialService()],
  };
}
