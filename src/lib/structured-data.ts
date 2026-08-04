import { site } from "./site";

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
      ...site.pricing.monthly.tiers.map((tier) => ({
        "@type": "Offer",
        name: `${tier.bins} bins — regular round`,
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
      })),
      ...site.pricing.oneOff.tiers.map((tier) => ({
        "@type": "Offer",
        name: `${tier.bins} bin${tier.bins === 1 ? "" : "s"} — one-off clean`,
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
      })),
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

export function commercialPageGraph() {
  return {
    "@context": "https://schema.org",
    "@graph": [localBusiness(), commercialService()],
  };
}
