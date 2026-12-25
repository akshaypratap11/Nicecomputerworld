import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import {
  deriveAvailability,
  extractFilterOptions,
  type CatalogFilterOptions,
  type CatalogLaptop,
} from "@/lib/catalog/helpers";
import {
  CATALOG_PAGE_SIZE,
  sanitizePostgrestSearch,
  type CatalogParams,
  type ScreenGroup,
} from "@/lib/catalog/params";
import { getPublicLaptopAvailability } from "./public-availability";

export interface CatalogResult {
  laptops: CatalogLaptop[];
  totalCount: number;
  totalPages: number;
  page: number;
  options: CatalogFilterOptions;
  configured: boolean;
  error: string | null;
}

const EMPTY_OPTIONS: CatalogFilterOptions = {
  brands: [],
  processors: [],
  rams: [],
  storages: [],
  storageTypes: [],
  screens: [],
  graphics: [],
  availabilities: [],
};

function toPublicPhotoUrl(supabaseUrl: string, path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, "");
  return `${supabaseUrl}/storage/v1/object/public/laptop-photos/${cleanPath}`;
}

function screenGroupClause(group: ScreenGroup): string {
  switch (group) {
    case "13":
      return "screen_inch.lt.13.9";
    case "14":
      return "and(screen_inch.gte.13.9,screen_inch.lt.15)";
    case "15-16":
      return "and(screen_inch.gte.15,screen_inch.lt.17)";
    case "17+":
      return "screen_inch.gte.17";
  }
}

interface RawLaptopRow {
  id: string;
  slug: string;
  brand: string;
  model: string;
  processor: string | null;
  ram_gb: number | null;
  storage_gb: number | null;
  storage_type: string | null;
  screen_inch: number | null;
  graphics: string | null;
  is_coming_soon: boolean;
  created_at: string;
  laptop_photos: Array<{
    path: string;
    is_main: boolean;
    sort_order: number;
  }> | null;
}

function mapLaptopRow(
  supabaseUrl: string,
  row: RawLaptopRow,
  inStock: boolean
): CatalogLaptop {
  const photos = [...(row.laptop_photos ?? [])].sort((a, b) => {
    if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
    return a.sort_order - b.sort_order;
  });
  const mainPhoto = photos[0];
  return {
    id: row.id,
    productCategory: "laptop",
    slug: row.slug,
    brand: row.brand,
    model: row.model,
    processor: row.processor,
    ramGb: row.ram_gb,
    storageGb: row.storage_gb,
    storageType: row.storage_type,
    screenInch: row.screen_inch,
    graphics: row.graphics,
    isComingSoon: row.is_coming_soon,
    availability: deriveAvailability(row.is_coming_soon, inStock ? 1 : 0),
    photoUrl: mainPhoto ? toPublicPhotoUrl(supabaseUrl, mainPhoto.path) : null,
    secondPhotoUrl: photos[1]
      ? toPublicPhotoUrl(supabaseUrl, photos[1].path)
      : null,
    createdAt: row.created_at,
  };
}

/**
 * Fetches published laptops with Zod-validated server-side filtering, sorting,
 * pagination (12 per page), and database-driven filter options.
 */
export async function getCatalogData(
  params: CatalogParams
): Promise<CatalogResult> {
  const env = getSupabasePublicEnvOrNull();

  if (!env) {
    return {
      laptops: [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
      options: EMPTY_OPTIONS,
      configured: false,
      error: null,
    };
  }

  try {
    const supabase = createPublicClient();

    // 1. Fetch distinct filter options strictly from published laptops in DB.
    const { data: facetRows, error: facetError } = await supabase
      .from("laptops")
      .select(
        `
        id,
        brand,
        processor,
        ram_gb,
        storage_gb,
        storage_type,
        screen_inch,
        graphics,
        is_coming_soon
      `
      )
      .eq("is_published", true)
      .eq("product_category", "laptop")
      .not("model", "ilike", "[SAMPLE]%");

    if (facetError) {
      return {
        laptops: [],
        totalCount: 0,
        totalPages: 0,
        page: 1,
        options: EMPTY_OPTIONS,
        configured: true,
        error: "Unable to load laptops right now. Please try again.",
      };
    }

    const facetAvailability = await getPublicLaptopAvailability(
      supabase,
      (facetRows ?? []).map((row) => row.id)
    );
    if (facetAvailability.error) {
      return {
        laptops: [],
        totalCount: 0,
        totalPages: 0,
        page: 1,
        options: EMPTY_OPTIONS,
        configured: true,
        error: facetAvailability.error,
      };
    }

    const options = extractFilterOptions(
      (facetRows ?? []).map((row) => {
        return {
          brand: row.brand,
          processor: row.processor,
          ramGb: row.ram_gb,
          storageGb: row.storage_gb,
          storageType: row.storage_type,
          screenInch: row.screen_inch,
          graphics: row.graphics,
          availability: deriveAvailability(
            row.is_coming_soon,
            facetAvailability.byLaptop.get(row.id) ? 1 : 0
          ),
        };
      })
    );

    // 2. Build filtered query (OR inside one filter, AND across filters).
    let query = supabase
      .from("laptops")
      .select(
        `
        id,
        slug,
        brand,
        model,
        processor,
        ram_gb,
        storage_gb,
        storage_type,
        screen_inch,
        graphics,
        is_coming_soon,
        created_at,
        laptop_photos ( path, is_main, sort_order )
      `,
        { count: "exact" }
      )
      .eq("is_published", true)
      .eq("product_category", "laptop")
      .not("model", "ilike", "[SAMPLE]%");

    const safeQ = sanitizePostgrestSearch(params.q);
    if (safeQ) {
      const pattern = `%${safeQ}%`;
      query = query.or(
        `brand.ilike.${pattern},model.ilike.${pattern},processor.ilike.${pattern}`
      );
    }

    if (params.brand.length > 0) {
      query = query.in("brand", params.brand);
    }
    if (params.processor.length > 0) {
      query = query.in("processor", params.processor);
    }
    if (params.ram.length > 0) {
      query = query.in("ram_gb", params.ram);
    }
    if (params.storage.length > 0) {
      query = query.in("storage_gb", params.storage);
    }
    if (params.storageType.length > 0) {
      query = query.in("storage_type", params.storageType);
    }
    if (params.graphics.length > 0) {
      query = query.in("graphics", params.graphics);
    }
    if (params.screen.length > 0) {
      query = query.or(params.screen.map(screenGroupClause).join(","));
    }

    // Apply sort order on Postgres
    if (params.sort === "brand_asc") {
      query = query
        .order("brand", { ascending: true })
        .order("model", { ascending: true });
    } else if (params.sort === "ram_desc") {
      query = query
        .order("ram_gb", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
    } else {
      query = query.order("created_at", { ascending: false });
    }

    // When availability filter is active, resolve hold-adjusted booleans before
    // pagination so the existing filter behavior remains correct.
    if (params.availability.length > 0) {
      const { data: rows, error: rowsError } = await query;
      if (rowsError) {
        return {
          laptops: [],
          totalCount: 0,
          totalPages: 0,
          page: 1,
          options,
          configured: true,
          error: "Unable to load laptops right now. Please try again.",
        };
      }

      const rawRows = (rows ?? []) as RawLaptopRow[];
      const availability = await getPublicLaptopAvailability(
        supabase,
        rawRows.map((row) => row.id)
      );
      if (availability.error) {
        return {
          laptops: [],
          totalCount: 0,
          totalPages: 0,
          page: 1,
          options,
          configured: true,
          error: availability.error,
        };
      }

      const filtered = rawRows
        .map((row) =>
          mapLaptopRow(env.url, row, availability.byLaptop.get(row.id) ?? false)
        )
        .filter((item) => params.availability.includes(item.availability));

      const totalCount = filtered.length;
      const totalPages = Math.max(1, Math.ceil(totalCount / CATALOG_PAGE_SIZE));
      const safePage = totalCount === 0 ? 1 : Math.min(params.page, totalPages);
      const start = (safePage - 1) * CATALOG_PAGE_SIZE;

      return {
        laptops: filtered.slice(start, start + CATALOG_PAGE_SIZE),
        totalCount,
        totalPages: totalCount === 0 ? 0 : totalPages,
        page: safePage,
        options,
        configured: true,
        error: null,
      };
    }

    // Standard Postgres pagination (12 per page)
    const from = (params.page - 1) * CATALOG_PAGE_SIZE;
    const to = from + CATALOG_PAGE_SIZE - 1;
    const { data: rows, count, error: rowsError } = await query.range(from, to);

    if (rowsError) {
      return {
        laptops: [],
        totalCount: 0,
        totalPages: 0,
        page: 1,
        options,
        configured: true,
        error: "Unable to load laptops right now. Please try again.",
      };
    }

    const totalCount = count ?? 0;
    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / CATALOG_PAGE_SIZE);
    const safePage = totalCount === 0 ? 1 : Math.min(params.page, totalPages);

    const rawRows = (rows ?? []) as RawLaptopRow[];
    const availability = await getPublicLaptopAvailability(
      supabase,
      rawRows.map((row) => row.id)
    );
    if (availability.error) {
      return {
        laptops: [],
        totalCount: 0,
        totalPages: 0,
        page: 1,
        options,
        configured: true,
        error: availability.error,
      };
    }

    return {
      laptops: rawRows.map((row) =>
        mapLaptopRow(env.url, row, availability.byLaptop.get(row.id) ?? false)
      ),
      totalCount,
      totalPages,
      page: safePage,
      options,
      configured: true,
      error: null,
    };
  } catch {
    return {
      laptops: [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
      options: EMPTY_OPTIONS,
      configured: true,
      error: "Unable to load laptops right now. Please try again.",
    };
  }
}
