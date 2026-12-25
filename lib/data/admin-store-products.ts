import "server-only";

import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import { sanitizePostgrestSearch } from "@/lib/catalog/params";
import type { AdminPhotoItem, AdminStockRow, AdminUnitRow } from "./admin-laptops";
import type { StoreProductCategory } from "@/lib/catalog/store-products";

export interface AdminStoreProduct {
  id: string;
  slug: string;
  category: StoreProductCategory;
  brand: string;
  model: string;
  isPublished: boolean;
  isComingSoon: boolean;
  warranty: string | null;
  description: string | null;
  extraSpecs: Record<string, string>;
  totalStock: number;
  thumbnailUrl: string | null;
  createdAt: string;
}

function getSpecs(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string"
    )
  );
}

function imageUrl(baseUrl: string, path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${baseUrl}/storage/v1/object/public/laptop-photos/${path.replace(/^\/+/, "")}`;
}

export async function getAdminStoreProducts(input: {
  category?: StoreProductCategory;
  q?: string;
}): Promise<{ items: AdminStoreProduct[]; error: string | null }> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) return { items: [], error: "Supabase is not configured." };

  const supabase = await createClient();
  let query = supabase
    .from("laptops")
    .select(`
      id, slug, product_category, brand, model, is_published, is_coming_soon,
      warranty, description, extra_specs, created_at,
      laptop_photos ( path, is_main, sort_order ),
      laptop_stock ( quantity )
    `)
    .in("product_category", ["desktop_pc", "led_tv", "monitor"])
    .order("created_at", { ascending: false });

  if (input.category) query = query.eq("product_category", input.category);
  const safeQ = sanitizePostgrestSearch(input.q ?? "");
  if (safeQ) query = query.or(`brand.ilike.%${safeQ}%,model.ilike.%${safeQ}%,slug.ilike.%${safeQ}%`);

  const { data, error } = await query;
  if (error) {
    return {
      items: [],
      error: error.code === "42703" || error.code === "PGRST204"
        ? "Run Supabase migration 007_store_product_categories.sql before managing computer and LED products."
        : "Unable to load computer and LED products.",
    };
  }

  return {
    items: (data ?? []).map((row) => {
      const photos = [...(row.laptop_photos ?? [])].sort((a, b) => {
        if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
        return a.sort_order - b.sort_order;
      });
      return {
        id: row.id,
        slug: row.slug,
        category: row.product_category as StoreProductCategory,
        brand: row.brand,
        model: row.model,
        isPublished: row.is_published,
        isComingSoon: row.is_coming_soon,
        warranty: row.warranty,
        description: row.description,
        extraSpecs: getSpecs(row.extra_specs),
        totalStock: (row.laptop_stock ?? []).reduce((sum, stock) => sum + stock.quantity, 0),
        thumbnailUrl: photos[0] ? imageUrl(env.url, photos[0].path) : null,
        createdAt: row.created_at,
      };
    }),
    error: null,
  };
}

export async function getAdminStoreProductDetail(id: string): Promise<{
  product: AdminStoreProduct | null;
  photos: AdminPhotoItem[];
  branches: AdminStockRow[];
  units: AdminUnitRow[];
  error: string | null;
}> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) return { product: null, photos: [], branches: [], units: [], error: "Supabase is not configured." };

  const supabase = await createClient();
  const [productRes, photosRes, branchesRes, stockRes, unitsRes] = await Promise.all([
    supabase
      .from("laptops")
      .select(`id, slug, product_category, brand, model, is_published, is_coming_soon, warranty, description, extra_specs, created_at, laptop_photos ( path, is_main, sort_order ), laptop_stock ( quantity )`)
      .eq("id", id)
      .in("product_category", ["desktop_pc", "led_tv", "monitor"])
      .maybeSingle(),
    supabase.from("laptop_photos").select("id, laptop_id, path, is_main, sort_order").eq("laptop_id", id).order("sort_order"),
    supabase.from("branches").select("id, name").order("name"),
    supabase.from("laptop_stock").select("branch_id, quantity").eq("laptop_id", id),
    supabase.from("laptop_units").select("*").eq("laptop_id", id).order("sold_at", { ascending: true, nullsFirst: true }).order("serial_no"),
  ]);

  if (productRes.error) return { product: null, photos: [], branches: [], units: [], error: "Unable to load product." };
  if (!productRes.data) return { product: null, photos: [], branches: [], units: [], error: null };

  const row = productRes.data;
  const photoRows = photosRes.data ?? [];
  const stockByBranch = new Map((stockRes.data ?? []).map((stock) => [stock.branch_id, stock.quantity]));
  const branchNames = new Map((branchesRes.data ?? []).map((branch) => [branch.id, branch.name]));
  const product: AdminStoreProduct = {
    id: row.id,
    slug: row.slug,
    category: row.product_category as StoreProductCategory,
    brand: row.brand,
    model: row.model,
    isPublished: row.is_published,
    isComingSoon: row.is_coming_soon,
    warranty: row.warranty,
    description: row.description,
    extraSpecs: getSpecs(row.extra_specs),
    totalStock: (row.laptop_stock ?? []).reduce((sum, stock) => sum + stock.quantity, 0),
    thumbnailUrl: null,
    createdAt: row.created_at,
  };

  return {
    product,
    photos: photoRows.map((photo) => ({
      id: photo.id,
      laptopId: photo.laptop_id,
      path: photo.path,
      url: imageUrl(env.url, photo.path),
      isMain: photo.is_main,
      sortOrder: photo.sort_order,
    })),
    branches: (branchesRes.data ?? []).map((branch) => ({
      branchId: branch.id,
      branchName: branch.name,
      quantity: stockByBranch.get(branch.id) ?? 0,
    })),
    units: (unitsRes.data ?? []).map((unit) => ({
      ...unit,
      branchName: unit.branch_id ? branchNames.get(unit.branch_id) ?? "Unknown branch" : "Unassigned",
    })),
    error: null,
  };
}
