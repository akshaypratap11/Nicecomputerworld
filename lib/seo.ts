import { siteConfig } from "./site-config";

const DEFAULT_LOCAL_URL = "http://localhost:3000";

/**
 * Resolves the canonical base URL for metadata, sitemaps, and structured data.
 * Uses NEXT_PUBLIC_SITE_URL first, then Vercel's production/preview URL, then localhost.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  return DEFAULT_LOCAL_URL;
}

export const SEO_KEYWORDS: string[] = [
  "NCworld",
  "NC World",
  "Nice Computer World",
  "NCworld Gajraula",
  "NC World Gajraula",
  "Nice Computer World Gajraula",
  "Gajraula laptop showroom",
  "Gajraula computer shop",
  "laptop store Gajraula Moradabad",
  "desktop computer Gajraula",
  "LED TV monitor Gajraula",
  "buy laptop in Gajraula",
];

/**
 * Builds schema.org ComputerStore (LocalBusiness) JSON-LD so search engines
 * associate NCworld, NC World, Nice Computer World, and Gajraula together.
 */
export function buildLocalBusinessJsonLd() {
  const siteUrl = getSiteUrl();

  return {
    "@context": "https://schema.org",
    "@type": "ComputerStore",
    "@id": `${siteUrl}/#store`,
    name: "NCworld",
    alternateName: [
      "NC World",
      "Nice Computer World",
      "NCworld Gajraula",
      "NC World Gajraula",
      "Nice Computer World Gajraula",
    ],
    description:
      "NCworld (Nice Computer World) in Gajraula Chopla, District Moradabad, Uttar Pradesh. Browse laptops, desktop computers, LED TVs, and monitors online, place a 24-hour hold or book a visit, and buy in store.",
    url: siteUrl,
    image: `${siteUrl}/ncworld-brand-logo.png`,
    logo: `${siteUrl}/ncworld-brand-logo.png`,
    telephone: siteConfig.phone,
    email: siteConfig.email,
    hasMap: siteConfig.mapUrl,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${siteConfig.address.line1}, ${siteConfig.address.line2}`,
      addressLocality: "Gajraula",
      addressRegion: "Uttar Pradesh",
      addressCountry: "IN",
    },
    areaServed: [
      "Gajraula",
      "Dhanaura",
      "Amroha",
      "Moradabad",
      "Hasanpur",
    ],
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
        opens: "10:30",
        closes: "20:30",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Sunday"],
        opens: "11:00",
        closes: "18:00",
      },
    ],
    sameAs: [siteConfig.mapUrl],
  };
}
