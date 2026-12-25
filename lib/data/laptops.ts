import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import {
  deriveAvailability,
  type CatalogLaptop,
} from "@/lib/catalog/helpers";
import { getPublicLaptopAvailability } from "./public-availability";

export interface HomeCatalogResult {
  laptops: CatalogLaptop[];
  brands: string[];
  configured: boolean;
  error: string | null;
}

function toPublicPhotoUrl(supabaseUrl: string, path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, "");
  return `${supabaseUrl}/storage/v1/object/public/laptop-photos/${cleanPath}`;
}

/**
 * Fetches published laptops newest first for the home page:
 * - Homepage laptop grid (all published laptops)
 * - Horizontal rows per use (Student, Office, Gaming, Editing)
 * - Brand tiles derived strictly from live database rows
 */
export async function getHomeCatalogLaptops(): Promise<HomeCatalogResult> {
  const env = getSupabasePublicEnvOrNull();

  if (!env) {
    return { laptops: [], brands: [], configured: false, error: null };
  }

  try {
    const supabase = createPublicClient();

    const pageSize = 500;
    const rows = [];

    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase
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
        laptop_photos (
          path,
          is_main,
          sort_order
        )
      `
        )
        .eq("is_published", true)
        .eq("product_category", "laptop")
        .not("model", "ilike", "[SAMPLE]%")
        .order("created_at", { ascending: false })
        .range(from, from + pageSize - 1);

      if (error) {
        return {
          laptops: [],
          brands: [],
          configured: true,
          error: "Unable to load laptops right now.",
        };
      }

      rows.push(...(data ?? []));
      if (!data || data.length < pageSize) break;
    }

    const availability = await getPublicLaptopAvailability(
      supabase,
      rows.map((row) => row.id)
    );
    if (availability.error) {
      return {
        laptops: [],
        brands: [],
        configured: true,
        error: availability.error,
      };
    }

    const laptops: CatalogLaptop[] = rows.map((row) => {
      const photos = [...(row.laptop_photos ?? [])].sort((a, b) => {
        if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
        return a.sort_order - b.sort_order;
      });
      const mainPhoto = photos[0];
      const inStock = availability.byLaptop.get(row.id) ?? false;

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
        photoUrl: mainPhoto ? toPublicPhotoUrl(env.url, mainPhoto.path) : null,
        secondPhotoUrl: photos[1]
          ? toPublicPhotoUrl(env.url, photos[1].path)
          : null,
        createdAt: row.created_at,
      };
    });

    const brands = Array.from(
      new Set(laptops.map((item) => item.brand.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b));

    return {
      laptops,
      brands,
      configured: true,
      error: null,
    };
  } catch {
    return {
      laptops: [],
      brands: [],
      configured: true,
      error: "Unable to load laptops right now.",
    };
  }
}
