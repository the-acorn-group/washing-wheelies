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
    priceRange: `£${site.pricing.tiers[0].price}–£${site.pricing.tiers.at(-1)!.price}`,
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
    offers: site.pricing.tiers.map((tier) => ({
      "@type": "Offer",
      name: `${tier.bins} bin${tier.bins === 1 ? "" : "s"}`,
      description: `${tier.bins} bin${tier.bins === 1 ? "" : "s"} cleaned ${site.pricing.cadence}`,
      price: String(tier.price),
      priceCurrency: "GBP",
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: tier.price,
        priceCurrency: "GBP",
        unitText: "every 4 weeks",
      },
      availability: "https://schema.org/InStock",
    })),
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
        areaServed: [{ "@type": "Place", name: `${town.name}, ${town.county}` }],
        provider: { "@id": ORG_ID },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Areas",
            item: `${site.url}/areas`,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: town.name,
            item: `${site.url}/areas/${town.slug}`,
          },
        ],
      },
    ],
  };
}
