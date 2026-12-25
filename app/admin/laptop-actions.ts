"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth/guards";
import {
  MAX_PHOTOS_PER_LAPTOP,
  addUnitSchema,
  generateLaptopSlug,
  laptopFormSchema,
  stockQuantitySchema,
} from "@/lib/admin/laptop-validation";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid identifier.");

export interface ActionResult<T = undefined> {
  ok: boolean;
  error: string | null;
  fieldErrors?: Record<string, string | undefined>;
  data?: T;
}

function mapZodIssues(
  issues: Array<{ path: PropertyKey[]; message: string }>
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !out[field]) {
      out[field] = issue.message;
    }
  }
  return out;
}

function revalidateStorePaths(slug?: string | null, laptopId?: string | null) {
  revalidatePath("/");
  revalidatePath("/laptops");
  revalidatePath("/computers");
  revalidatePath("/led");
  revalidatePath("/admin/products");
  if (slug) {
    revalidatePath(`/laptops/${encodeURIComponent(slug)}`);
    revalidatePath(`/products/${encodeURIComponent(slug)}`);
  }
  revalidatePath("/admin/laptops");
  revalidatePath("/admin/stock");
  if (laptopId) {
    revalidatePath(`/admin/laptops/${laptopId}`);
    revalidatePath(`/admin/laptops/${laptopId}/preview`);
  }
}

async function generateUniqueSlug(
  supabase: Awaited<ReturnType<typeof createClient>>,
  brand: string,
  model: string,
  excludeId?: string
): Promise<string> {
  const base = generateLaptopSlug(brand, model);
  let candidate = base;
  let suffix = 2;

  for (let i = 0; i < 40; i++) {
    let query = supabase.from("laptops").select("id").eq("slug", candidate);
    if (excludeId) query = query.neq("id", excludeId);
    const { data } = await query.maybeSingle();
    if (!data) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return `${base}-${Date.now().toString(36)}`;
}

/* -------------------------------------------------------------------------- */
/* OWNER ONLY: Laptops CRUD                                                   */
/* -------------------------------------------------------------------------- */

function mergeGenerationIntoExtraSpecs(
  existingExtraSpecs: unknown,
  generation: string | null
): Record<string, string> {
  const next: Record<string, string> = {};
  if (
    existingExtraSpecs &&
    typeof existingExtraSpecs === "object" &&
    !Array.isArray(existingExtraSpecs)
  ) {
    for (const [k, v] of Object.entries(existingExtraSpecs)) {
      if (typeof v === "string" && k !== "generation") {
        next[k] = v;
      }
    }
  }
  if (generation) {
    next.generation = generation;
  }
  return next;
}

export async function createLaptopAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string; slug: string }>> {
  await requireAdminPermission("laptops");

  const parsed = laptopFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const slug = await generateUniqueSlug(
    supabase,
    parsed.data.brand,
    parsed.data.model
  );

  const { generation, ...laptopData } = parsed.data;

  const { data, error } = await supabase
    .from("laptops")
    .insert({
      slug,
      product_category: "laptop",
      ...laptopData,
      extra_specs: mergeGenerationIntoExtraSpecs({}, generation),
      is_published: false,
    })
    .select("id, slug")
    .single();

  if (error || !data) {
    return {
      ok: false,
      error: "Could not save laptop details. Please try again.",
    };
  }

  revalidateStorePaths(data.slug, data.id);
  return { ok: true, error: null, data };
}

export async function updateLaptopAction(
  laptopId: string,
  rawInput: unknown,
  publishAfterSave = false
): Promise<ActionResult<{ id: string; slug: string; isPublished: boolean }>> {
  await requireAdminPermission("laptops");

  if (!uuidSchema.safeParse(laptopId).success) {
    return { ok: false, error: "Invalid laptop ID." };
  }

  const parsed = laptopFormSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Please fix the highlighted fields.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();

  const { data: existing, error: fetchError } = await supabase
    .from("laptops")
    .select("id, slug, is_published, extra_specs")
    .eq("product_category", "laptop")
    .eq("id", laptopId)
    .maybeSingle();

  if (fetchError || !existing) {
    return { ok: false, error: "Laptop not found." };
  }

  const nextPublished = publishAfterSave ? true : existing.is_published;

  // Publishing requires brand, model, and at least one photo.
  if (nextPublished) {
    const { count: photoCount } = await supabase
      .from("laptop_photos")
      .select("id", { count: "exact", head: true })
      .eq("laptop_id", laptopId);

    if (!photoCount || photoCount < 1) {
      return {
        ok: false,
        error: "Upload at least one photo before publishing.",
      };
    }
  }

  // Slug never changes after publishing.
  const nextSlug = existing.is_published
    ? existing.slug
    : await generateUniqueSlug(
        supabase,
        parsed.data.brand,
        parsed.data.model,
        laptopId
      );

  const { generation, ...laptopData } = parsed.data;

  const { error: updateError } = await supabase
    .from("laptops")
    .update({
      slug: nextSlug,
      ...laptopData,
      extra_specs: mergeGenerationIntoExtraSpecs(existing.extra_specs, generation),
      is_published: nextPublished,
    })
    .eq("product_category", "laptop")
    .eq("id", laptopId);

  if (updateError) {
    return { ok: false, error: "Could not save changes. Please try again." };
  }

  revalidateStorePaths(existing.slug, laptopId);
  if (nextSlug !== existing.slug) {
    revalidateStorePaths(nextSlug, laptopId);
  }

  return {
    ok: true,
    error: null,
    data: { id: laptopId, slug: nextSlug, isPublished: nextPublished },
  };
}

export async function setLaptopPublishedAction(
  laptopId: string,
  publish: boolean
): Promise<ActionResult> {
  await requireAdminPermission("laptops");

  if (!uuidSchema.safeParse(laptopId).success) {
    return { ok: false, error: "Invalid laptop ID." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("laptops")
    .select("id, slug, brand, model")
    .eq("product_category", "laptop")
    .eq("id", laptopId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Laptop not found." };
  }

  if (publish) {
    if (!existing.brand.trim() || !existing.model.trim()) {
      return {
        ok: false,
        error: "Brand and model are required to publish.",
      };
    }
    const { count: photoCount } = await supabase
      .from("laptop_photos")
      .select("id", { count: "exact", head: true })
      .eq("laptop_id", laptopId);

    if (!photoCount || photoCount < 1) {
      return {
        ok: false,
        error: "Add at least one photo before publishing this laptop.",
      };
    }
  }

  const { error } = await supabase
    .from("laptops")
    .update({ is_published: publish })
    .eq("product_category", "laptop")
    .eq("id", laptopId);

  if (error) {
    return { ok: false, error: "Could not update publish status." };
  }

  revalidateStorePaths(existing.slug, laptopId);
  return { ok: true, error: null };
}

export async function duplicateLaptopAction(
  laptopId: string
): Promise<ActionResult<{ id: string }>> {
  await requireAdminPermission("laptops");

  if (!uuidSchema.safeParse(laptopId).success) {
    return { ok: false, error: "Invalid laptop ID." };
  }

  const supabase = await createClient();
  const { data: source, error: fetchError } = await supabase
    .from("laptops")
    .select("*")
    .eq("product_category", "laptop")
    .eq("id", laptopId)
    .maybeSingle();

  if (fetchError || !source) {
    return { ok: false, error: "Source laptop not found." };
  }

  const copyModel = `${source.model} (Copy)`.slice(0, 140);
  const slug = await generateUniqueSlug(supabase, source.brand, copyModel);

  // Copy specs only as a draft — no photos, no stock, no serial units.
  const { data: created, error: insertError } = await supabase
    .from("laptops")
    .insert({
      slug,
      product_category: "laptop",
      extra_specs: source.extra_specs ?? {},
      brand: source.brand,
      model: copyModel,
      processor: source.processor,
      ram_gb: source.ram_gb,
      storage_gb: source.storage_gb,
      storage_type: source.storage_type,
      screen_inch: source.screen_inch,
      graphics: source.graphics,
      os: source.os,
      battery: source.battery,
      weight_kg: source.weight_kg,
      color: source.color,
      warranty: source.warranty,
      description: source.description,
      use_tags: source.use_tags,
      is_coming_soon: source.is_coming_soon,
      is_published: false,
    })
    .select("id")
    .single();

  if (insertError || !created) {
    return { ok: false, error: "Could not duplicate laptop." };
  }

  revalidateStorePaths(slug, created.id);
  return { ok: true, error: null, data: { id: created.id } };
}

export async function deleteLaptopAction(
  laptopId: string
): Promise<ActionResult> {
  await requireAdminPermission("laptops");

  if (!uuidSchema.safeParse(laptopId).success) {
    return { ok: false, error: "Invalid laptop ID." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("laptops")
    .select("id, slug, laptop_photos ( path )")
    .eq("product_category", "laptop")
    .eq("id", laptopId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Laptop not found." };
  }

  const photoPaths = (existing.laptop_photos ?? [])
    .map((p) => p.path)
    .filter(Boolean);

  if (photoPaths.length > 0) {
    await supabase.storage.from("laptop-photos").remove(photoPaths);
  }

  const { error } = await supabase.from("laptops").delete().eq("product_category", "laptop").eq("id", laptopId);
  if (error) {
    return { ok: false, error: "Could not delete laptop." };
  }

  revalidateStorePaths(existing.slug, laptopId);
  return { ok: true, error: null };
}

/* -------------------------------------------------------------------------- */
/* OWNER ONLY: Photos                                                         */
/* -------------------------------------------------------------------------- */

export async function registerPhotoAction(
  laptopId: string,
  storagePath: string
): Promise<
  ActionResult<{ id: string; path: string; isMain: boolean; sortOrder: number }>
> {
  await requireAdminPermission("laptops");

  if (!uuidSchema.safeParse(laptopId).success) {
    return { ok: false, error: "Invalid laptop ID." };
  }

  const cleanPath = storagePath.trim();
  if (!cleanPath || !cleanPath.startsWith(`${laptopId}/`)) {
    return { ok: false, error: "Invalid photo path." };
  }

  const supabase = await createClient();
  const { data: existingPhotos, error: listError } = await supabase
    .from("laptop_photos")
    .select("id, is_main, sort_order")
    .eq("laptop_id", laptopId)
    .order("sort_order", { ascending: true });

  if (listError) {
    return { ok: false, error: "Could not verify existing photos." };
  }

  if ((existingPhotos?.length ?? 0) >= MAX_PHOTOS_PER_LAPTOP) {
    await supabase.storage.from("laptop-photos").remove([cleanPath]);
    return {
      ok: false,
      error: `Maximum ${MAX_PHOTOS_PER_LAPTOP} photos allowed per laptop.`,
    };
  }

  const hasMain = (existingPhotos ?? []).some((p) => p.is_main);
  const nextOrder =
    existingPhotos && existingPhotos.length > 0
      ? Math.max(...existingPhotos.map((p) => p.sort_order)) + 1
      : 0;

  const { data: inserted, error: insertError } = await supabase
    .from("laptop_photos")
    .insert({
      laptop_id: laptopId,
      path: cleanPath,
      is_main: !hasMain,
      sort_order: nextOrder,
    })
    .select("id, path, is_main, sort_order")
    .single();

  if (insertError || !inserted) {
    await supabase.storage.from("laptop-photos").remove([cleanPath]);
    return { ok: false, error: "Could not save photo record." };
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", laptopId)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, laptopId);
  return {
    ok: true,
    error: null,
    data: {
      id: inserted.id,
      path: inserted.path,
      isMain: inserted.is_main,
      sortOrder: inserted.sort_order,
    },
  };
}

export async function setMainPhotoAction(
  laptopId: string,
  photoId: string
): Promise<ActionResult> {
  await requireAdminPermission("laptops");

  if (
    !uuidSchema.safeParse(laptopId).success ||
    !uuidSchema.safeParse(photoId).success
  ) {
    return { ok: false, error: "Invalid identifier." };
  }

  const supabase = await createClient();

  const { error: clearError } = await supabase
    .from("laptop_photos")
    .update({ is_main: false })
    .eq("laptop_id", laptopId);

  if (clearError) {
    return { ok: false, error: "Could not update main photo." };
  }

  const { error: setError } = await supabase
    .from("laptop_photos")
    .update({ is_main: true })
    .eq("id", photoId)
    .eq("laptop_id", laptopId);

  if (setError) {
    return { ok: false, error: "Could not update main photo." };
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", laptopId)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, laptopId);
  return { ok: true, error: null };
}

export async function reorderPhotosAction(
  laptopId: string,
  orderedPhotoIds: string[]
): Promise<ActionResult> {
  await requireAdminPermission("laptops");

  if (!uuidSchema.safeParse(laptopId).success) {
    return { ok: false, error: "Invalid laptop ID." };
  }

  if (
    !Array.isArray(orderedPhotoIds) ||
    orderedPhotoIds.length === 0 ||
    orderedPhotoIds.length > MAX_PHOTOS_PER_LAPTOP ||
    !orderedPhotoIds.every((id) => uuidSchema.safeParse(id).success)
  ) {
    return { ok: false, error: "Invalid photo order." };
  }

  const supabase = await createClient();

  for (let i = 0; i < orderedPhotoIds.length; i++) {
    const { error } = await supabase
      .from("laptop_photos")
      .update({ sort_order: i })
      .eq("id", orderedPhotoIds[i])
      .eq("laptop_id", laptopId);

    if (error) {
      return { ok: false, error: "Could not save photo order." };
    }
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", laptopId)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, laptopId);
  return { ok: true, error: null };
}

export async function deletePhotoAction(
  laptopId: string,
  photoId: string
): Promise<ActionResult> {
  await requireAdminPermission("laptops");

  if (
    !uuidSchema.safeParse(laptopId).success ||
    !uuidSchema.safeParse(photoId).success
  ) {
    return { ok: false, error: "Invalid identifier." };
  }

  const supabase = await createClient();

  const { data: photo } = await supabase
    .from("laptop_photos")
    .select("id, path, is_main")
    .eq("id", photoId)
    .eq("laptop_id", laptopId)
    .maybeSingle();

  if (!photo) {
    return { ok: false, error: "Photo not found." };
  }

  const { error: deleteError } = await supabase
    .from("laptop_photos")
    .delete()
    .eq("id", photoId)
    .eq("laptop_id", laptopId);

  if (deleteError) {
    return { ok: false, error: "Could not delete photo record." };
  }

  await supabase.storage.from("laptop-photos").remove([photo.path]);

  // Ensure another photo becomes main if the main photo was deleted.
  if (photo.is_main) {
    const { data: remaining } = await supabase
      .from("laptop_photos")
      .select("id")
      .eq("laptop_id", laptopId)
      .order("sort_order", { ascending: true })
      .limit(1);

    if (remaining && remaining[0]) {
      await supabase
        .from("laptop_photos")
        .update({ is_main: true })
        .eq("id", remaining[0].id);
    }
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", laptopId)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, laptopId);
  return { ok: true, error: null };
}

/* -------------------------------------------------------------------------- */
/* OWNER & STAFF: Stock quantities & Serial units                             */
/* -------------------------------------------------------------------------- */

export async function updateStockQuantityAction(
  rawInput: unknown
): Promise<ActionResult<{ quantity: number }>> {
  await requireAdminPermission("stock");

  const parsed = stockQuantitySchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid stock quantity.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("laptop_stock").upsert(
    {
      laptop_id: parsed.data.laptopId,
      branch_id: parsed.data.branchId,
      quantity: parsed.data.quantity,
    },
    { onConflict: "laptop_id,branch_id" }
  );

  if (error) {
    return { ok: false, error: "Could not update stock quantity." };
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", parsed.data.laptopId)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, parsed.data.laptopId);
  return { ok: true, error: null, data: { quantity: parsed.data.quantity } };
}

export async function addLaptopUnitAction(
  rawInput: unknown
): Promise<ActionResult<{ id: string }>> {
  await requireAdminPermission("stock");

  const parsed = addUnitSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Check serial number details.",
      fieldErrors: mapZodIssues(parsed.error.issues),
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("laptop_units")
    .insert({
      laptop_id: parsed.data.laptopId,
      branch_id: parsed.data.branchId,
      serial_no: parsed.data.serialNo.toUpperCase(),
      warranty_until: parsed.data.warrantyUntil,
    })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        ok: false,
        error: "This serial number already exists.",
        fieldErrors: { serialNo: "Duplicate serial number." },
      };
    }
    return { ok: false, error: "Could not add serial unit." };
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", parsed.data.laptopId)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, parsed.data.laptopId);
  return { ok: true, error: null, data: { id: data.id } };
}

export async function markUnitSoldAction(
  unitId: string
): Promise<ActionResult<{ soldAt: string; newQuantity: number }>> {
  await requireAdminPermission("stock");

  if (!uuidSchema.safeParse(unitId).success) {
    return { ok: false, error: "Invalid unit ID." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("mark_unit_sold", {
    p_unit_id: unitId,
  });

  if (error) {
    const msg = error.message ?? "";
    if (msg.includes("ALREADY_SOLD")) {
      return { ok: false, error: "This unit is already marked as sold." };
    }
    if (msg.includes("OUT_OF_STOCK")) {
      return {
        ok: false,
        error: "Cannot mark sold because branch stock is already 0.",
      };
    }
    if (msg.includes("BRANCH_REQUIRED")) {
      return { ok: false, error: "This unit has no branch assigned." };
    }
    return { ok: false, error: "Could not mark unit as sold." };
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return { ok: false, error: "Unexpected response from database." };
  }

  const { data: laptop } = await supabase
    .from("laptops")
    .select("slug")
    .eq("id", row.laptop_id)
    .maybeSingle();

  revalidateStorePaths(laptop?.slug, row.laptop_id);
  return {
    ok: true,
    error: null,
    data: { soldAt: row.sold_at, newQuantity: row.new_quantity },
  };
}
