"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminPermission } from "@/lib/auth/guards";
import {
  bannerCreateSchema,
  bannerUpdateSchema,
} from "@/lib/banners/validation";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid banner ID.");

export interface BannerActionResult<T = undefined> {
  ok: boolean;
  error: string | null;
  data?: T;
}

function revalidateBannerPaths() {
  revalidatePath("/");
  revalidatePath("/admin/banners");
}

export async function createBannerAction(
  rawInput: unknown
): Promise<BannerActionResult<{ id: string }>> {
  await requireAdminPermission("banners");

  const parsed = bannerCreateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid banner details.",
    };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("banners")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);

  const nextOrder =
    existing && existing[0] ? existing[0].sort_order + 1 : 0;

  const { data: inserted, error } = await supabase
    .from("banners")
    .insert({
      image_path: parsed.data.imagePath,
      title: parsed.data.title,
      link: parsed.data.link,
      sort_order: nextOrder,
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !inserted) {
    await supabase.storage.from("banners").remove([parsed.data.imagePath]);
    return { ok: false, error: "Could not save banner record." };
  }

  revalidateBannerPaths();
  return { ok: true, error: null, data: { id: inserted.id } };
}

export async function updateBannerAction(
  rawInput: unknown
): Promise<BannerActionResult> {
  await requireAdminPermission("banners");

  const parsed = bannerUpdateSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid banner update.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("banners")
    .update({
      title: parsed.data.title,
      link: parsed.data.link,
      is_active: parsed.data.isActive,
    })
    .eq("id", parsed.data.id);

  if (error) {
    return { ok: false, error: "Could not update banner." };
  }

  revalidateBannerPaths();
  return { ok: true, error: null };
}

export async function toggleBannerActiveAction(
  bannerId: string,
  isActive: boolean
): Promise<BannerActionResult> {
  await requireAdminPermission("banners");

  if (!uuidSchema.safeParse(bannerId).success) {
    return { ok: false, error: "Invalid banner ID." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("banners")
    .update({ is_active: isActive })
    .eq("id", bannerId);

  if (error) {
    return { ok: false, error: "Could not toggle banner visibility." };
  }

  revalidateBannerPaths();
  return { ok: true, error: null };
}

export async function reorderBannersAction(
  orderedIds: string[]
): Promise<BannerActionResult> {
  await requireAdminPermission("banners");

  if (
    !Array.isArray(orderedIds) ||
    orderedIds.length === 0 ||
    !orderedIds.every((id) => uuidSchema.safeParse(id).success)
  ) {
    return { ok: false, error: "Invalid banner order." };
  }

  const supabase = await createClient();
  for (let i = 0; i < orderedIds.length; i++) {
    const { error } = await supabase
      .from("banners")
      .update({ sort_order: i })
      .eq("id", orderedIds[i]);

    if (error) {
      return { ok: false, error: "Could not save banner order." };
    }
  }

  revalidateBannerPaths();
  return { ok: true, error: null };
}

export async function deleteBannerAction(
  bannerId: string
): Promise<BannerActionResult> {
  await requireAdminPermission("banners");

  if (!uuidSchema.safeParse(bannerId).success) {
    return { ok: false, error: "Invalid banner ID." };
  }

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("banners")
    .select("id, image_path")
    .eq("id", bannerId)
    .maybeSingle();

  if (!existing) {
    return { ok: false, error: "Banner not found." };
  }

  const { error } = await supabase.from("banners").delete().eq("id", bannerId);
  if (error) {
    return { ok: false, error: "Could not delete banner." };
  }

  await supabase.storage.from("banners").remove([existing.image_path]);
  revalidateBannerPaths();
  return { ok: true, error: null };
}
