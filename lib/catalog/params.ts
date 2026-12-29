import { z } from "zod";

export const CATALOG_PAGE_SIZE = 12;

export const SCREEN_GROUPS = ["13", "14", "15-16", "17+"] as const;
export type ScreenGroup = (typeof SCREEN_GROUPS)[number];

export const SCREEN_GROUP_LABELS: Record<ScreenGroup, string> = {
  "13": '13"',
  "14": '14"',
  "15-16": '15–16"',
  "17+": '17"+',
};

export const AVAILABILITY_VALUES = [
  "in_stock",
  "out_of_stock",
  "coming_soon",
] as const;
export type AvailabilityFilter = (typeof AVAILABILITY_VALUES)[number];

export const AVAILABILITY_LABELS: Record<AvailabilityFilter, string> = {
  in_stock: "Available in store",
  out_of_stock: "Available in store",
  coming_soon: "Coming soon",
};

export const SORT_VALUES = ["newest", "brand_asc", "ram_desc"] as const;
export type CatalogSort = (typeof SORT_VALUES)[number];

export const SORT_LABELS: Record<CatalogSort, string> = {
  newest: "Newest",
  brand_asc: "Brand A–Z",
  ram_desc: "RAM high to low",
};

const safeStringItem = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, ""));

const rawStringArray = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((val) => {
    if (!val) return [];
    const list = Array.isArray(val) ? val : [val];
    return Array.from(
      new Set(
        list
          .flatMap((entry) => entry.split(","))
          .map((item) => item.trim())
          .filter(Boolean)
      )
    );
  });

const catalogSearchSchema = z.object({
  q: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      if (!raw) return "";
      return raw.trim().slice(0, 80);
    }),
  brand: rawStringArray.pipe(z.array(safeStringItem).max(20)),
  processor: rawStringArray.pipe(z.array(safeStringItem).max(20)),
  ram: rawStringArray.transform((items) =>
    Array.from(
      new Set(
        items
          .map((item) => Number.parseInt(item, 10))
          .filter((n) => Number.isFinite(n) && n > 0 && n <= 1024)
      )
    ).slice(0, 20)
  ),
  storage: rawStringArray.transform((items) =>
    Array.from(
      new Set(
        items
          .map((item) => Number.parseInt(item, 10))
          .filter((n) => Number.isFinite(n) && n > 0 && n <= 16384)
      )
    ).slice(0, 20)
  ),
  storageType: rawStringArray.pipe(z.array(safeStringItem).max(10)),
  screen: rawStringArray.transform((items) =>
    Array.from(
      new Set(
        items.filter((item): item is ScreenGroup =>
          (SCREEN_GROUPS as readonly string[]).includes(item)
        )
      )
    )
  ),
  graphics: rawStringArray.pipe(z.array(safeStringItem).max(20)),
  availability: rawStringArray.transform((items) =>
    Array.from(
      new Set(
        items.filter((item): item is AvailabilityFilter =>
          (AVAILABILITY_VALUES as readonly string[]).includes(item)
        )
      )
    )
  ),
  sort: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v): CatalogSort => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw && (SORT_VALUES as readonly string[]).includes(raw)
        ? (raw as CatalogSort)
        : "newest";
    }),
  page: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      const parsed = raw ? Number.parseInt(raw, 10) : 1;
      return Number.isFinite(parsed) && parsed >= 1 && parsed <= 500
        ? parsed
        : 1;
    }),
});

export type CatalogParams = z.infer<typeof catalogSearchSchema>;

export const DEFAULT_CATALOG_PARAMS: CatalogParams = {
  q: "",
  brand: [],
  processor: [],
  ram: [],
  storage: [],
  storageType: [],
  screen: [],
  graphics: [],
  availability: [],
  sort: "newest",
  page: 1,
};

/**
 * Validates raw Next.js searchParams with Zod.
 * Invalid parameters safely fall back to empty/default values.
 */
export function parseCatalogParams(
  raw: Record<string, string | string[] | undefined>
): CatalogParams {
  const result = catalogSearchSchema.safeParse(raw);
  if (!result.success) {
    return { ...DEFAULT_CATALOG_PARAMS };
  }
  return result.data;
}

/**
 * Sanitizes a search string before passing to PostgREST `.ilike` / `.or`.
 * Removes filter syntax delimiters so user input can never alter query logic.
 */
export function sanitizePostgrestSearch(raw: string): string {
  return raw
    .replace(/[,()%*\\"'`]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

/**
 * Serializes validated catalog params into canonical URLSearchParams.
 * Omits empty arrays, empty search, default sort, and page 1.
 */
export function buildCatalogSearchParams(
  params: CatalogParams
): URLSearchParams {
  const sp = new URLSearchParams();

  if (params.q.trim()) sp.set("q", params.q.trim());
  if (params.brand.length > 0) sp.set("brand", params.brand.join(","));
  if (params.processor.length > 0) sp.set("processor", params.processor.join(","));
  if (params.ram.length > 0) sp.set("ram", params.ram.join(","));
  if (params.storage.length > 0) sp.set("storage", params.storage.join(","));
  if (params.storageType.length > 0) {
    sp.set("storageType", params.storageType.join(","));
  }
  if (params.screen.length > 0) sp.set("screen", params.screen.join(","));
  if (params.graphics.length > 0) sp.set("graphics", params.graphics.join(","));
  if (params.availability.length > 0) {
    sp.set("availability", params.availability.join(","));
  }
  if (params.sort !== "newest") sp.set("sort", params.sort);
  if (params.page > 1) sp.set("page", String(params.page));

  return sp;
}

export function buildCatalogHref(params: CatalogParams): string {
  const qs = buildCatalogSearchParams(params).toString();
  return qs ? `/laptops?${qs}` : "/laptops";
}

export function countActiveFilters(params: CatalogParams): number {
  return (
    params.brand.length +
    params.processor.length +
    params.ram.length +
    params.storage.length +
    params.storageType.length +
    params.screen.length +
    params.graphics.length +
    params.availability.length
  );
}
