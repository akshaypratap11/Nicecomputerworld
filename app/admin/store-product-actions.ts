"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth/guards";
import { generateLaptopSlug } from "@/lib/admin/laptop-validation";
import { STORE_PRODUCT_CATEGORIES } from "@/lib/catalog/store-products";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid();
const productSchema = z.object({
  category: z.enum(STORE_PRODUCT_CATEGORIES),
  brand: z.string().trim().min(1).max(80),
  model: z.string().trim().min(1).max(140),
  description: z.string().trim().max(4000).optional().default(""),
  warranty: z.string().trim().max(120).optional().default(""),
  is_coming_soon: z.boolean().default(false),
  extra_specs: z.record(z.string().trim().min(1).max(60), z.string().trim().max(180)).default({}),
});

export interface StoreProductActionResult<T = undefined> {
  ok: boolean;
  error: string | null;
  data?: T;
}

function revalidateProductPages(slug?: string | null, id?: string | null) {
  revalidatePath("/");
  revalidatePath("/computers");
  revalidatePath("/led");
  revalidatePath("/admin/products");
  if (slug) revalidatePath(`/products/${encodeURIComponent(slug)}`);
  if (id) revalidatePath(`/admin/products/${id}`);
}

async function uniqueSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  brand: string,
  model: string,
  excludeId?: string
) {
  const base = generateLaptopSlug(brand, model);
  let candidate = base;
  for (let suffix = 2; suffix <= 40; suffix += 1) {
    let query = supabase.from("laptops").select("id").eq("slug", candidate);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    candidate = `${base}-${suffix}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function createStoreProductAction(raw: unknown): Promise<StoreProductActionResult<{ id: string; slug: string }>> {
  await requireAdminPermission("laptops");
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the product details." };

  const supabase = await createClient();
  const slug = await uniqueSlug(supabase, parsed.data.brand, parsed.data.model);
  const { data, error } = await supabase.from("laptops").insert({
    slug,
    product_category: parsed.data.category,
    extra_specs: parsed.data.extra_specs,
    brand: parsed.data.brand,
    model: parsed.data.model,
    description: parsed.data.description || null,
    warranty: parsed.data.warranty || null,
    is_coming_soon: parsed.data.is_coming_soon,
    use_tags: [],
    is_published: false,
  }).select("id, slug").single();

  if (error || !data) return { ok: false, error: "Could not save product details." };
  revalidateProductPages(data.slug, data.id);
  return { ok: true, error: null, data };
}

export async function updateStoreProductAction(
  id: string,
  raw: unknown,
  publishAfterSave = false
): Promise<StoreProductActionResult<{ id: string; slug: string; isPublished: boolean }>> {
  await requireAdminPermission("laptops");
  if (!uuidSchema.safeParse(id).success) return { ok: false, error: "Invalid product ID." };
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Check the product details." };

  const supabase = await createClient();
  const { data: existing, error: existingError } = await supabase
    .from("laptops")
    .select("id, slug, product_category, is_published")
    .eq("id", id)
    .in("product_category", [...STORE_PRODUCT_CATEGORIES])
    .maybeSingle();
  if (existingError || !existing) return { ok: false, error: "Product not found." };
  if (existing.product_category !== parsed.data.category) return { ok: false, error: "Product category cannot be changed after creation." };

  if (publishAfterSave) {
    const { count } = await supabase.from("laptop_photos").select("id", { count: "exact", head: true }).eq("laptop_id", id);
    if (!count) return { ok: false, error: "Add at least one product photo before publishing." };
  }

  const slug = existing.is_published ? existing.slug : await uniqueSlug(supabase, parsed.data.brand, parsed.data.model, id);
  const { error } = await supabase.from("laptops").update({
    slug,
    extra_specs: parsed.data.extra_specs,
    brand: parsed.data.brand,
    model: parsed.data.model,
    description: parsed.data.description || null,
    warranty: parsed.data.warranty || null,
    is_coming_soon: parsed.data.is_coming_soon,
    is_published: publishAfterSave || existing.is_published,
  }).eq("id", id).in("product_category", [...STORE_PRODUCT_CATEGORIES]);

  if (error) return { ok: false, error: "Could not save product changes." };
  revalidateProductPages(existing.slug, id);
  revalidateProductPages(slug, id);
  return { ok: true, error: null, data: { id, slug, isPublished: publishAfterSave || existing.is_published } };
}

export async function setStoreProductPublishedAction(id: string, publish: boolean): Promise<StoreProductActionResult> {
  await requireAdminPermission("laptops");
  if (!uuidSchema.safeParse(id).success) return { ok: false, error: "Invalid product ID." };
  const supabase = await createClient();
  const { data: product } = await supabase.from("laptops").select("id, slug, brand, model, product_category").eq("id", id).in("product_category", [...STORE_PRODUCT_CATEGORIES]).maybeSingle();
  if (!product) return { ok: false, error: "Product not found." };
  if (publish) {
    const { count } = await supabase.from("laptop_photos").select("id", { count: "exact", head: true }).eq("laptop_id", id);
    if (!product.brand.trim() || !product.model.trim() || !count) return { ok: false, error: "Brand, model, and at least one photo are required before publishing." };
  }
  const { error } = await supabase.from("laptops").update({ is_published: publish }).eq("id", id).in("product_category", [...STORE_PRODUCT_CATEGORIES]);
  if (error) return { ok: false, error: "Could not update publish status." };
  revalidateProductPages(product.slug, id);
  return { ok: true, error: null };
}

export async function deleteStoreProductAction(id: string): Promise<StoreProductActionResult> {
  await requireAdminPermission("laptops");
  if (!uuidSchema.safeParse(id).success) return { ok: false, error: "Invalid product ID." };
  const supabase = await createClient();
  const { data: product } = await supabase.from("laptops").select("id, slug, product_category").eq("id", id).in("product_category", [...STORE_PRODUCT_CATEGORIES]).maybeSingle();
  if (!product) return { ok: false, error: "Product not found." };
  const { data: photos } = await supabase.from("laptop_photos").select("path").eq("laptop_id", id);
  const { error } = await supabase.from("laptops").delete().eq("id", id).in("product_category", [...STORE_PRODUCT_CATEGORIES]);
  if (error) return { ok: false, error: "Could not delete product." };
  if (photos?.length) await supabase.storage.from("laptop-photos").remove(photos.map((photo) => photo.path));
  revalidateProductPages(product.slug, id);
  return { ok: true, error: null };
}
