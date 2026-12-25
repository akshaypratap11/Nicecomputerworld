import { formatStorageGb } from "./helpers";

export interface SpecRow {
  label: string;
  value: string;
}

export interface SpecGroup {
  title: string;
  rows: SpecRow[];
}

function cleanText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

export function extractGenerationFromExtraSpecs(extraSpecs: unknown): string | null {
  if (!extraSpecs || typeof extraSpecs !== "object" || Array.isArray(extraSpecs)) {
    return null;
  }
  const raw = (extraSpecs as Record<string, unknown>).generation;
  return typeof raw === "string" ? cleanText(raw) : null;
}

/**
 * Groups product specifications in order:
 * Performance, Display, Storage, Battery and weight, Software.
 * Empty rows and empty groups are hidden.
 */
export function buildSpecGroups(laptop: {
  processor: string | null;
  generation?: string | null;
  ramGb: number | null;
  graphics: string | null;
  screenInch: number | null;
  storageGb: number | null;
  storageType: string | null;
  battery: string | null;
  weightKg: number | null;
  color: string | null;
  os: string | null;
  warranty: string | null;
}): SpecGroup[] {
  const groups: SpecGroup[] = [
    {
      title: "Performance",
      rows: [
        cleanText(laptop.processor)
          ? { label: "Processor", value: cleanText(laptop.processor)! }
          : null,
        cleanText(laptop.generation)
          ? { label: "Generation", value: cleanText(laptop.generation)! }
          : null,
        laptop.ramGb
          ? { label: "Memory (RAM)", value: `${laptop.ramGb} GB` }
          : null,
        cleanText(laptop.graphics)
          ? { label: "Graphics", value: cleanText(laptop.graphics)! }
          : null,
      ].filter((r): r is SpecRow => r !== null),
    },
    {
      title: "Display",
      rows: [
        laptop.screenInch
          ? { label: "Screen size", value: `${laptop.screenInch}"` }
          : null,
      ].filter((r): r is SpecRow => r !== null),
    },
    {
      title: "Storage",
      rows: [
        laptop.storageGb
          ? { label: "Capacity", value: formatStorageGb(laptop.storageGb) }
          : null,
        cleanText(laptop.storageType)
          ? { label: "Type", value: cleanText(laptop.storageType)! }
          : null,
      ].filter((r): r is SpecRow => r !== null),
    },
    {
      title: "Battery and weight",
      rows: [
        cleanText(laptop.battery)
          ? { label: "Battery", value: cleanText(laptop.battery)! }
          : null,
        laptop.weightKg
          ? { label: "Weight", value: `${laptop.weightKg} kg` }
          : null,
        cleanText(laptop.color)
          ? { label: "Colour", value: cleanText(laptop.color)! }
          : null,
      ].filter((r): r is SpecRow => r !== null),
    },
    {
      title: "Software",
      rows: [
        cleanText(laptop.os)
          ? { label: "Operating system", value: cleanText(laptop.os)! }
          : null,
        cleanText(laptop.warranty)
          ? { label: "Warranty", value: cleanText(laptop.warranty)! }
          : null,
      ].filter((r): r is SpecRow => r !== null),
    },
  ];

  return groups.filter((group) => group.rows.length > 0);
}

/**
 * Builds schema.org Product JSON-LD strictly WITHOUT price, offers, or invented ratings.
 */
export function buildProductJsonLd(laptop: {
  brand: string;
  model: string;
  slug: string;
  description: string | null;
  color: string | null;
  photoUrls: string[];
  siteUrl?: string;
}): Record<string, unknown> {
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${laptop.brand} ${laptop.model}`,
    brand: {
      "@type": "Brand",
      name: laptop.brand,
    },
    sku: laptop.slug,
    category: "Laptop",
  };

  if (laptop.description?.trim()) {
    jsonLd.description = laptop.description.trim();
  }
  if (laptop.color?.trim()) {
    jsonLd.color = laptop.color.trim();
  }
  if (laptop.photoUrls.length > 0) {
    jsonLd.image = laptop.photoUrls;
  }
  if (laptop.siteUrl?.trim()) {
    const base = laptop.siteUrl.trim().replace(/\/+$/, "");
    jsonLd.url = `${base}/laptops/${encodeURIComponent(laptop.slug)}`;
  }

  return jsonLd;
}
