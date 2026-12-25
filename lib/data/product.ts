import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import {
  deriveAvailability,
  type CatalogLaptop,
} from "@/lib/catalog/helpers";
import { getPublicLaptopAvailability } from "./public-availability";
import { isSampleBranch } from "./branches";
import type { AvailabilityFilter } from "@/lib/catalog/params";
import { extractGenerationFromExtraSpecs } from "@/lib/catalog/spec-utils";

export interface ProductPhoto {
  id: string;
  url: string;
  isMain: boolean;
}

export interface BranchAvailability {
  branchId: string;
  branchName: string;
  address: string;
  inStock: boolean; // Never expose exact numeric quantity
}

export interface ApprovedReview {
  id: string;
  name: string;
  rating: number;
  body: string | null;
  createdAt: string;
}

export interface ProductDetail {
  id: string;
  slug: string;
  brand: string;
  model: string;
  processor: string | null;
  generation: string | null;
  ramGb: number | null;
  storageGb: number | null;
  storageType: string | null;
  screenInch: number | null;
  graphics: string | null;
  os: string | null;
  battery: string | null;
  weightKg: number | null;
  color: string | null;
  warranty: string | null;
  description: string | null;
  useTags: string[];
  isComingSoon: boolean;
  availability: AvailabilityFilter;
  photos: ProductPhoto[];
  branchAvailability: BranchAvailability[];
  reviews: ApprovedReview[];
  similarLaptops: CatalogLaptop[];
}

export type ProductFetchResult =
  | { status: "ok"; product: ProductDetail }
  | { status: "not_found" }
  | { status: "error"; message: string };

function toPublicPhotoUrl(supabaseUrl: string, path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, "");
  return `${supabaseUrl}/storage/v1/object/public/laptop-photos/${cleanPath}`;
}

function sortPhotos(
  photos: Array<{ id: string; path: string; is_main: boolean; sort_order: number }> | null,
  supabaseUrl: string
): ProductPhoto[] {
  return [...(photos ?? [])]
    .sort((a, b) => {
      if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
      return a.sort_order - b.sort_order;
    })
    .map((p) => ({
      id: p.id,
      url: toPublicPhotoUrl(supabaseUrl, p.path),
      isMain: p.is_main,
    }));
}

/**
 * Fetches a single published laptop by slug with photos, branch availability
 * (boolean In stock / Out of stock — never exact quantity), approved reviews,
 * and up to 4 similar published laptops.
 */
export async function getLaptopBySlug(
  slug: string
): Promise<ProductFetchResult> {
  const cleanSlug = slug.trim();
  if (!cleanSlug || cleanSlug.length > 160) {
    return { status: "not_found" };
  }

  const env = getSupabasePublicEnvOrNull();
  if (!env) {
    return {
      status: "error",
      message: "Supabase is not configured yet.",
    };
  }

  try {
    const supabase = createPublicClient();

    const { data: row, error } = await supabase
      .from("laptops")
      .select(
        `
        id,
        slug,
        brand,
        model,
        processor,
        extra_specs,
        ram_gb,
        storage_gb,
        storage_type,
        screen_inch,
        graphics,
        os,
        battery,
        weight_kg,
        color,
        warranty,
        description,
        use_tags,
        is_coming_soon,
        created_at,
        laptop_photos ( id, path, is_main, sort_order )
      `
      )
      .eq("slug", cleanSlug)
      .eq("is_published", true)
      .eq("product_category", "laptop")
      .not("model", "ilike", "[SAMPLE]%")
      .maybeSingle();

    if (error) {
      return {
        status: "error",
        message: "Unable to load laptop details right now.",
      };
    }

    if (!row) {
      return { status: "not_found" };
    }

    const photos = sortPhotos(row.laptop_photos, env.url);

    // Fetch branches, approved reviews, and similar published laptops in parallel
    const [branchesRes, reviewsRes, similarRes] = await Promise.all([
      supabase.from("branches").select("id, name, address").order("name"),
      supabase
        .from("reviews")
        .select("id, name, rating, body, created_at")
        .eq("laptop_id", row.id)
        .eq("is_approved", true)
        .order("created_at", { ascending: false }),
      supabase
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
          use_tags,
          is_coming_soon,
          created_at,
          laptop_photos ( path, is_main, sort_order )
        `
        )
        .eq("is_published", true)
        .eq("product_category", "laptop")
        .not("model", "ilike", "[SAMPLE]%")
        .neq("id", row.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    const candidates = similarRes.data ?? [];
    const availability = await getPublicLaptopAvailability(
      supabase,
      [row.id, ...candidates.map((candidate) => candidate.id)]
    );
    if (availability.error) {
      return {
        status: "error",
        message: availability.error,
      };
    }

    const inStockBranches = new Set(
      availability.rows
        .filter((entry) => entry.inStock && entry.branchId)
        .map((entry) => entry.branchId)
    );
    const productInStock = availability.byLaptop.get(row.id) ?? false;
    const productAvailability = deriveAvailability(
      row.is_coming_soon,
      productInStock ? 1 : 0
    );

    const branchAvailability: BranchAvailability[] = (branchesRes.data ?? [])
      .filter((branch) => !isSampleBranch(branch))
      .map(
      (b) => ({
        branchId: b.id,
        branchName: b.name,
        address: b.address,
        inStock: inStockBranches.has(b.id),
      })
      );

    const reviews: ApprovedReview[] = (reviewsRes.data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      rating: r.rating,
      body: r.body,
      createdAt: r.created_at,
    }));

    const currentTags = new Set(
      (row.use_tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean)
    );
    const similarLaptops: CatalogLaptop[] = candidates
      .map((candidate) => {
        const candidateTags = (candidate.use_tags ?? []).map((t) =>
          t.trim().toLowerCase()
        );
        const tagMatches = candidateTags.filter((t) => currentTags.has(t)).length;
        const brandMatch =
          candidate.brand.trim().toLowerCase() === row.brand.trim().toLowerCase()
            ? 1
            : 0;
        const score = tagMatches * 2 + brandMatch;

        const cPhotos = [...(candidate.laptop_photos ?? [])].sort((a, b) => {
          if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
          return a.sort_order - b.sort_order;
        });
        const candidateInStock =
          availability.byLaptop.get(candidate.id) ?? false;

        return {
          score,
          item: {
            id: candidate.id,
            productCategory: "laptop",
            slug: candidate.slug,
            brand: candidate.brand,
            model: candidate.model,
            processor: candidate.processor,
            ramGb: candidate.ram_gb,
            storageGb: candidate.storage_gb,
            storageType: candidate.storage_type,
            screenInch: candidate.screen_inch,
            graphics: candidate.graphics,
            isComingSoon: candidate.is_coming_soon,
            availability: deriveAvailability(
              candidate.is_coming_soon,
              candidateInStock ? 1 : 0
            ),
            photoUrl: cPhotos[0]
              ? toPublicPhotoUrl(env.url, cPhotos[0].path)
              : null,
            secondPhotoUrl: cPhotos[1]
              ? toPublicPhotoUrl(env.url, cPhotos[1].path)
              : null,
            createdAt: candidate.created_at,
          } satisfies CatalogLaptop,
        };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4)
      .map((entry) => entry.item);

    return {
      status: "ok",
      product: {
        id: row.id,
        slug: row.slug,
        brand: row.brand,
        model: row.model,
        processor: row.processor,
        generation: extractGenerationFromExtraSpecs(row.extra_specs),
        ramGb: row.ram_gb,
        storageGb: row.storage_gb,
        storageType: row.storage_type,
        screenInch: row.screen_inch,
        graphics: row.graphics,
        os: row.os,
        battery: row.battery,
        weightKg: row.weight_kg,
        color: row.color,
        warranty: row.warranty,
        description: row.description,
        useTags: row.use_tags ?? [],
        isComingSoon: row.is_coming_soon,
        availability: productAvailability,
        photos,
        branchAvailability,
        reviews,
        similarLaptops,
      },
    };
  } catch {
    return {
      status: "error",
      message: "Unable to load laptop details right now.",
    };
  }
}
