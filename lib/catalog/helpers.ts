import type {
  AvailabilityFilter,
  CatalogParams,
  ScreenGroup,
} from "./params";
import { AVAILABILITY_VALUES, SCREEN_GROUPS } from "./params";
import type { ProductCategory } from "./store-products";

export interface CatalogLaptop {
  id: string;
  productCategory: ProductCategory;
  slug: string;
  brand: string;
  model: string;
  processor: string | null;
  ramGb: number | null;
  storageGb: number | null;
  storageType: string | null;
  screenInch: number | null;
  graphics: string | null;
  isComingSoon: boolean;
  availability: AvailabilityFilter;
  photoUrl: string | null;
  secondPhotoUrl: string | null;
  createdAt: string;
}

export interface CatalogFilterOptions {
  brands: string[];
  processors: string[];
  rams: number[];
  storages: number[];
  storageTypes: string[];
  screens: ScreenGroup[];
  graphics: string[];
  availabilities: AvailabilityFilter[];
}

export function deriveAvailability(
  isComingSoon: boolean,
  totalStock: number
): AvailabilityFilter {
  if (isComingSoon) return "coming_soon";
  return totalStock > 0 ? "in_stock" : "out_of_stock";
}

export function screenInchToGroup(
  screenInch: number | null
): ScreenGroup | null {
  if (screenInch === null || !Number.isFinite(screenInch)) return null;
  if (screenInch < 13.9) return "13";
  if (screenInch < 15.0) return "14";
  if (screenInch < 17.0) return "15-16";
  return "17+";
}

export function formatStorageGb(gb: number): string {
  return gb >= 1024 ? `${Number((gb / 1024).toFixed(1))} TB` : `${gb} GB`;
}

export function formatUseLabel(tag: string): string {
  if (!tag) return "";
  return tag.charAt(0).toUpperCase() + tag.slice(1).toLowerCase();
}

export function buildKeySpecsLine(laptop: {
  processor: string | null;
  ramGb: number | null;
  storageGb: number | null;
  storageType: string | null;
  screenInch: number | null;
}): string {
  const storage = laptop.storageGb
    ? laptop.storageType
      ? `${formatStorageGb(laptop.storageGb)} ${laptop.storageType}`
      : formatStorageGb(laptop.storageGb)
    : null;

  const parts = [
    laptop.processor,
    laptop.ramGb ? `${laptop.ramGb} GB` : null,
    storage,
    laptop.screenInch ? `${laptop.screenInch}"` : null,
  ].filter(Boolean);

  return parts.length > 0 ? parts.join(" · ") : "Full specs available in store";
}

/**
 * Pure filter-option builder derived strictly from database rows (no hardcoded lists).
 */
export function extractFilterOptions(
  rows: Array<{
    brand: string;
    processor: string | null;
    ramGb: number | null;
    storageGb: number | null;
    storageType: string | null;
    screenInch: number | null;
    graphics: string | null;
    availability: AvailabilityFilter;
  }>
): CatalogFilterOptions {
  const brands = new Set<string>();
  const processors = new Set<string>();
  const rams = new Set<number>();
  const storages = new Set<number>();
  const storageTypes = new Set<string>();
  const screens = new Set<ScreenGroup>();
  const graphics = new Set<string>();
  const availabilities = new Set<AvailabilityFilter>();

  for (const row of rows) {
    if (row.brand?.trim()) brands.add(row.brand.trim());
    if (row.processor?.trim()) processors.add(row.processor.trim());
    if (row.ramGb && Number.isFinite(row.ramGb)) rams.add(row.ramGb);
    if (row.storageGb && Number.isFinite(row.storageGb)) {
      storages.add(row.storageGb);
    }
    if (row.storageType?.trim()) storageTypes.add(row.storageType.trim());
    const group = screenInchToGroup(row.screenInch);
    if (group) screens.add(group);
    if (row.graphics?.trim()) graphics.add(row.graphics.trim());
    availabilities.add(row.availability);
  }

  return {
    brands: Array.from(brands).sort((a, b) => a.localeCompare(b)),
    processors: Array.from(processors).sort((a, b) => a.localeCompare(b)),
    rams: Array.from(rams).sort((a, b) => a - b),
    storages: Array.from(storages).sort((a, b) => a - b),
    storageTypes: Array.from(storageTypes).sort((a, b) => a.localeCompare(b)),
    screens: SCREEN_GROUPS.filter((g) => screens.has(g)),
    graphics: Array.from(graphics).sort((a, b) => a.localeCompare(b)),
    availabilities: AVAILABILITY_VALUES.filter((a) => availabilities.has(a)),
  };
}

/**
 * Pure predicate matching OR within each filter and AND across filters.
 * Used for availability post-filtering and automated unit testing.
 */
export function matchesCatalogFilters(
  laptop: CatalogLaptop,
  params: CatalogParams
): boolean {
  if (params.q.trim()) {
    const q = params.q.trim().toLowerCase();
    const haystack = [laptop.brand, laptop.model, laptop.processor ?? ""]
      .join(" ")
      .toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (
    params.brand.length > 0 &&
    !params.brand.some((b) => b.toLowerCase() === laptop.brand.toLowerCase())
  ) {
    return false;
  }

  if (
    params.processor.length > 0 &&
    !params.processor.some(
      (p) => p.toLowerCase() === (laptop.processor ?? "").toLowerCase()
    )
  ) {
    return false;
  }

  if (
    params.ram.length > 0 &&
    (!laptop.ramGb || !params.ram.includes(laptop.ramGb))
  ) {
    return false;
  }

  if (
    params.storage.length > 0 &&
    (!laptop.storageGb || !params.storage.includes(laptop.storageGb))
  ) {
    return false;
  }

  if (
    params.storageType.length > 0 &&
    !params.storageType.some(
      (t) => t.toLowerCase() === (laptop.storageType ?? "").toLowerCase()
    )
  ) {
    return false;
  }

  if (params.screen.length > 0) {
    const group = screenInchToGroup(laptop.screenInch);
    if (!group || !params.screen.includes(group)) return false;
  }

  if (
    params.graphics.length > 0 &&
    !params.graphics.some(
      (g) => g.toLowerCase() === (laptop.graphics ?? "").toLowerCase()
    )
  ) {
    return false;
  }

  if (
    params.availability.length > 0 &&
    !params.availability.includes(laptop.availability)
  ) {
    return false;
  }

  return true;
}

export function sortCatalogLaptops(
  laptops: CatalogLaptop[],
  sort: CatalogParams["sort"]
): CatalogLaptop[] {
  const copy = [...laptops];
  if (sort === "brand_asc") {
    return copy.sort(
      (a, b) =>
        a.brand.localeCompare(b.brand) || a.model.localeCompare(b.model)
    );
  }
  if (sort === "ram_desc") {
    return copy.sort(
      (a, b) =>
        (b.ramGb ?? -1) - (a.ramGb ?? -1) ||
        b.createdAt.localeCompare(a.createdAt)
    );
  }
  return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
