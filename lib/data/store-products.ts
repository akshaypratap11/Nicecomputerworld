import "server-only";

import { deriveAvailability } from "@/lib/catalog/helpers";
import type { AvailabilityFilter } from "@/lib/catalog/params";
import {
  STORE_PRODUCT_CATEGORIES,
  type StoreProductCategory,
} from "@/lib/catalog/store-products";
import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import { getPublicLaptopAvailability } from "./public-availability";

export interface StoreProductPhoto {
  id: string;
  url: string;
  isMain: boolean;
  sortOrder: number;
}

export interface StoreProduct {
  id: string;
  slug: string;
  brand: string;
  model: string;
  category: StoreProductCategory;
  extraSpecs: Record<string, string>;
  description: string | null;
  warranty: string | null;
  isComingSoon: boolean;
  availability: AvailabilityFilter;
  photos: StoreProductPhoto[];
  createdAt: string;
}

export type StoreProductResult =
  | { status: "ok"; product: StoreProduct; branchAvailability: Array<{ id: string; name: string; address: string; inStock: boolean }> }
  | { status: "not_found" }
  | { status: "error"; message: string };

function publicPhotoUrl(baseUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${baseUrl}/storage/v1/object/public/laptop-photos/${path.replace(/^\/+/, "")}`;
}

function mapSpecs(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] =>
        typeof entry[0] === "string" && typeof entry[1] === "string" && Boolean(entry[1].trim())
    )
  );
}

function mapRow(baseUrl: string, row: Record<string, unknown>, inStock: boolean): StoreProduct {
  const category = STORE_PRODUCT_CATEGORIES.includes(row.product_category as StoreProductCategory)
    ? (row.product_category as StoreProductCategory)
    : "desktop_pc";
  const photos = Array.isArray(row.laptop_photos) ? row.laptop_photos as Array<Record<string, unknown>> : [];
  const orderedPhotos = [...photos].sort((a, b) => {
    if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
    return Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0);
  });

  return {
    id: String(row.id),
    slug: String(row.slug),
    brand: String(row.brand),
    model: String(row.model),
    category,
    extraSpecs: mapSpecs(row.extra_specs),
    description: typeof row.description === "string" ? row.description : null,
    warranty: typeof row.warranty === "string" ? row.warranty : null,
    isComingSoon: Boolean(row.is_coming_soon),
    availability: deriveAvailability(Boolean(row.is_coming_soon), inStock ? 1 : 0),
    photos: orderedPhotos.map((photo) => ({
      id: String(photo.id),
      url: publicPhotoUrl(baseUrl, String(photo.path)),
      isMain: Boolean(photo.is_main),
      sortOrder: Number(photo.sort_order ?? 0),
    })),
    createdAt: String(row.created_at),
  };
}

const STORE_PRODUCT_SELECT = `
  id, slug, brand, model, product_category, extra_specs, description, warranty,
  is_coming_soon, created_at,
  laptop_photos ( id, path, is_main, sort_order )
`;

export async function getStoreProducts(
  categories: readonly StoreProductCategory[]
): Promise<{ products: StoreProduct[]; configured: boolean; error: string | null }> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) return { products: [], configured: false, error: null };

  try {
    const supabase = createPublicClient();
    const pageSize = 500;
    const rows = [];

    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase
        .from("laptops")
        .select(STORE_PRODUCT_SELECT)
        .in("product_category", [...categories])
        .eq("is_published", true)
        .not("model", "ilike", "[SAMPLE]%")
        .order("created_at", { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) {
        const migrationMissing = error.code === "42703" || error.code === "PGRST204";
        return {
          products: [],
          configured: true,
          error: migrationMissing
            ? "Run Supabase migration 007_store_product_categories.sql to enable this category."
            : "Unable to load products right now.",
        };
      }

      rows.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }

    const availability = await getPublicLaptopAvailability(supabase, rows.map((row) => row.id));
    if (availability.error) return { products: [], configured: true, error: availability.error };

    return {
      products: rows.map((row) => mapRow(env.url, row, availability.byLaptop.get(row.id) ?? false)),
      configured: true,
      error: null,
    };
  } catch {
    return { products: [], configured: true, error: "Unable to load products right now." };
  }
}

export async function getStoreProductBySlug(slug: string): Promise<StoreProductResult> {
  const cleanSlug = slug.trim();
  if (!cleanSlug || cleanSlug.length > 160) return { status: "not_found" };

  const env = getSupabasePublicEnvOrNull();
  if (!env) return { status: "error", message: "Supabase is not configured yet." };

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("laptops")
      .select(STORE_PRODUCT_SELECT)
      .eq("slug", cleanSlug)
      .in("product_category", [...STORE_PRODUCT_CATEGORIES])
      .eq("is_published", true)
      .not("model", "ilike", "[SAMPLE]%")
      .maybeSingle();

    if (error) {
      return {
        status: "error",
        message: error.code === "42703" || error.code === "PGRST204"
          ? "Run Supabase migration 007_store_product_categories.sql to enable this category."
          : "Unable to load product details right now.",
      };
    }
    if (!data) return { status: "not_found" };

    const [availability, branchesRes] = await Promise.all([
      getPublicLaptopAvailability(supabase, [data.id]),
      supabase.from("branches").select("id, name, address").order("name"),
    ]);
    if (availability.error) return { status: "error", message: availability.error };

    const availableBranches = new Set(
      availability.rows.filter((row) => row.inStock && row.branchId).map((row) => row.branchId)
    );
    const product = mapRow(env.url, data, availability.byLaptop.get(data.id) ?? false);

    return {
      status: "ok",
      product,
      branchAvailability: (branchesRes.data ?? [])
        .filter((branch) => !branch.name.trim().toLowerCase().startsWith("[sample]") && !branch.address.trim().toLowerCase().startsWith("[sample address"))
        .map((branch) => ({
          id: branch.id,
          name: branch.name,
          address: branch.address,
          inStock: availableBranches.has(branch.id),
        })),
    };
  } catch {
    return { status: "error", message: "Unable to load product details right now." };
  }
}
