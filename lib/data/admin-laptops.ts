import "server-only";

import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  ADMIN_PAGE_SIZE,
  LOW_STOCK_THRESHOLD,
  type AdminListParams,
} from "@/lib/admin/laptop-validation";
import { sanitizePostgrestSearch } from "@/lib/catalog/params";
import type { Branch, Laptop, LaptopUnit } from "@/types/database";

export interface AdminLaptopListItem {
  id: string;
  slug: string;
  brand: string;
  model: string;
  isPublished: boolean;
  isComingSoon: boolean;
  totalStock: number;
  thumbnailUrl: string | null;
  createdAt: string;
}

export interface AdminPhotoItem {
  id: string;
  laptopId: string;
  path: string;
  url: string;
  isMain: boolean;
  sortOrder: number;
}

export interface AdminStockRow {
  branchId: string;
  branchName: string;
  quantity: number;
}

export interface AdminUnitRow extends LaptopUnit {
  branchName: string;
}

function toPublicPhotoUrl(supabaseUrl: string, path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const cleanPath = path.replace(/^\/+/, "");
  return `${supabaseUrl}/storage/v1/object/public/laptop-photos/${cleanPath}`;
}

export async function getAdminLaptopList(params: AdminListParams): Promise<{
  items: AdminLaptopListItem[];
  brands: string[];
  totalCount: number;
  totalPages: number;
  page: number;
  error: string | null;
}> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) {
    return {
      items: [],
      brands: [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
      error: "Supabase is not configured.",
    };
  }

  const supabase = await createClient();

  let query = supabase
    .from("laptops")
    .select(
      `
      id,
      slug,
      brand,
      model,
      is_published,
      is_coming_soon,
      created_at,
      laptop_photos ( path, is_main, sort_order ),
      laptop_stock ( quantity )
    `
    )
    .order("created_at", { ascending: false });
  query = query.eq("product_category", "laptop");

  const safeQ = sanitizePostgrestSearch(params.q);
  if (safeQ) {
    const pattern = `%${safeQ}%`;
    query = query.or(
      `brand.ilike.${pattern},model.ilike.${pattern},slug.ilike.${pattern}`
    );
  }
  if (params.brand) {
    query = query.eq("brand", params.brand);
  }

  const [listRes, brandsRes] = await Promise.all([
    query,
    supabase
      .from("laptops")
      .select("brand")
      .eq("product_category", "laptop")
      .order("brand", { ascending: true }),
  ]);

  if (listRes.error) {
    return {
      items: [],
      brands: [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
      error: "Unable to load laptops.",
    };
  }

  const brands = Array.from(
    new Set((brandsRes.data ?? []).map((r) => r.brand.trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b));

  let mapped: AdminLaptopListItem[] = (listRes.data ?? []).map((row) => {
    const photos = [...(row.laptop_photos ?? [])].sort((a, b) => {
      if (a.is_main !== b.is_main) return a.is_main ? -1 : 1;
      return a.sort_order - b.sort_order;
    });
    const totalStock = (row.laptop_stock ?? []).reduce(
      (sum, entry) => sum + (entry.quantity ?? 0),
      0
    );

    return {
      id: row.id,
      slug: row.slug,
      brand: row.brand,
      model: row.model,
      isPublished: row.is_published,
      isComingSoon: row.is_coming_soon,
      totalStock,
      thumbnailUrl: photos[0] ? toPublicPhotoUrl(env.url, photos[0].path) : null,
      createdAt: row.created_at,
    };
  });

  if (params.lowStock) {
    mapped = mapped.filter((item) => item.totalStock <= LOW_STOCK_THRESHOLD);
  }

  const totalCount = mapped.length;
  const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / ADMIN_PAGE_SIZE);
  const page = totalCount === 0 ? 1 : Math.min(params.page, totalPages);
  const start = (page - 1) * ADMIN_PAGE_SIZE;

  return {
    items: mapped.slice(start, start + ADMIN_PAGE_SIZE),
    brands,
    totalCount,
    totalPages,
    page,
    error: null,
  };
}

export async function getAdminLaptopDetail(id: string): Promise<{
  laptop: Laptop | null;
  photos: AdminPhotoItem[];
  branches: Branch[];
  stock: AdminStockRow[];
  units: AdminUnitRow[];
  error: string | null;
}> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) {
    return {
      laptop: null,
      photos: [],
      branches: [],
      stock: [],
      units: [],
      error: "Supabase is not configured.",
    };
  }

  const supabase = await createClient();

  const [laptopRes, photosRes, branchesRes, stockRes, unitsRes] = await Promise.all([
    supabase
      .from("laptops")
      .select("*")
      .eq("product_category", "laptop")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("laptop_photos")
      .select("id, laptop_id, path, is_main, sort_order")
      .eq("laptop_id", id)
      .order("sort_order", { ascending: true }),
    supabase.from("branches").select("*").order("name", { ascending: true }),
    supabase
      .from("laptop_stock")
      .select("branch_id, quantity")
      .eq("laptop_id", id),
    supabase
      .from("laptop_units")
      .select("*")
      .eq("laptop_id", id)
      .order("sold_at", { ascending: true, nullsFirst: true })
      .order("serial_no", { ascending: true }),
  ]);

  if (laptopRes.error) {
    return {
      laptop: null,
      photos: [],
      branches: [],
      stock: [],
      units: [],
      error: "Unable to load laptop.",
    };
  }

  if (!laptopRes.data) {
    return {
      laptop: null,
      photos: [],
      branches: branchesRes.data ?? [],
      stock: [],
      units: [],
      error: null,
    };
  }

  const branches = branchesRes.data ?? [];
  const branchNameById = new Map(branches.map((b) => [b.id, b.name]));
  const qtyByBranch = new Map(
    (stockRes.data ?? []).map((s) => [s.branch_id, s.quantity])
  );

  const stock: AdminStockRow[] = branches.map((b) => ({
    branchId: b.id,
    branchName: b.name,
    quantity: qtyByBranch.get(b.id) ?? 0,
  }));

  const photos: AdminPhotoItem[] = (photosRes.data ?? []).map((p) => ({
    id: p.id,
    laptopId: p.laptop_id,
    path: p.path,
    url: toPublicPhotoUrl(env.url, p.path),
    isMain: p.is_main,
    sortOrder: p.sort_order,
  }));

  const units: AdminUnitRow[] = (unitsRes.data ?? []).map((u) => ({
    ...u,
    branchName: u.branch_id ? (branchNameById.get(u.branch_id) ?? "Unknown branch") : "Unassigned",
  }));

  return {
    laptop: laptopRes.data,
    photos,
    branches,
    stock,
    units,
    error: null,
  };
}

export async function getAdminStockOverview(): Promise<{
  laptops: Array<{
    id: string;
    brand: string;
    model: string;
    isPublished: boolean;
    stock: AdminStockRow[];
    units: AdminUnitRow[];
  }>;
  branches: Branch[];
  error: string | null;
}> {
  const supabase = await createClient();

  const [laptopsRes, branchesRes, stockRes, unitsRes] = await Promise.all([
    supabase
      .from("laptops")
      .select("id, brand, model, is_published")
      .eq("product_category", "laptop")
      .order("brand", { ascending: true })
      .order("model", { ascending: true }),
    supabase.from("branches").select("*").order("name", { ascending: true }),
    supabase.from("laptop_stock").select("laptop_id, branch_id, quantity"),
    supabase
      .from("laptop_units")
      .select("*")
      .order("sold_at", { ascending: true, nullsFirst: true })
      .order("serial_no", { ascending: true }),
  ]);

  if (laptopsRes.error || branchesRes.error) {
    return {
      laptops: [],
      branches: [],
      error: "Unable to load stock records.",
    };
  }

  const branches = branchesRes.data ?? [];
  const branchNameById = new Map(branches.map((b) => [b.id, b.name]));

  const stockMap = new Map<string, Map<string, number>>();
  for (const s of stockRes.data ?? []) {
    if (!stockMap.has(s.laptop_id)) stockMap.set(s.laptop_id, new Map());
    stockMap.get(s.laptop_id)!.set(s.branch_id, s.quantity);
  }

  const unitsMap = new Map<string, AdminUnitRow[]>();
  for (const u of unitsRes.data ?? []) {
    if (!unitsMap.has(u.laptop_id)) unitsMap.set(u.laptop_id, []);
    unitsMap.get(u.laptop_id)!.push({
      ...u,
      branchName: u.branch_id ? (branchNameById.get(u.branch_id) ?? "Unknown branch") : "Unassigned",
    });
  }

  return {
    branches,
    error: null,
    laptops: (laptopsRes.data ?? []).map((laptop) => {
      const qtyByBranch = stockMap.get(laptop.id) ?? new Map<string, number>();
      return {
        id: laptop.id,
        brand: laptop.brand,
        model: laptop.model,
        isPublished: laptop.is_published,
        stock: branches.map((b) => ({
          branchId: b.id,
          branchName: b.name,
          quantity: qtyByBranch.get(b.id) ?? 0,
        })),
        units: unitsMap.get(laptop.id) ?? [],
      };
    }),
  };
}
