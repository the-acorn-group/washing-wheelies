import { site } from "./site";

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.washingwheelies.co.uk";

const ORG_ID = `${SITE_URL}#business`;
const RESIDENTIAL_SERVICE_ID = `${SITE_URL}#service-residential`;
const COMMERCIAL_SERVICE_ID = `${SITE_URL}/commercial#service-commercial`;

const areaServed = () =>
  site.counties.map((c) => ({ "@type": "AdministrativeArea", name: c }));

function localBusiness() {
  return {
    "@type": "CleaningService",
    "@id": ORG_ID,
    name: site.name,
    url: SITE_URL,
    telephone: site.phone,
    email: site.email,
    description: site.tagline,
    priceRange: "£10–£15",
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
    offers: site.plans.map((p) => ({
      "@type": "Offer",
      name: p.name,
      description: p.cadence,
      price: p.price.replace(/[^\d]/g, ""),
      priceCurrency: "GBP",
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
