import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createClient, createPublicClient } from "@/lib/supabase/server";

export interface BannerItem {
  id: string;
  imagePath: string;
  imageUrl: string;
  title: string;
  link: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

function toPublicBannerUrl(supabaseUrl: string, path: string): string {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  const clean = path.replace(/^\/+/, "");
  return `${supabaseUrl}/storage/v1/object/public/banners/${clean}`;
}

export async function getActiveBanners(): Promise<BannerItem[]> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) return [];

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("banners")
      .select("id, image_path, title, link, sort_order, is_active, created_at")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((row) => ({
      id: row.id,
      imagePath: row.image_path,
      imageUrl: toPublicBannerUrl(env.url, row.image_path),
      title: row.title,
      link: row.link,
      sortOrder: row.sort_order,
      isActive: row.is_active,
      createdAt: row.created_at,
    }));
  } catch {
    return [];
  }
}

export async function getAllBannersForAdmin(): Promise<{
  banners: BannerItem[];
  error: string | null;
}> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) {
    return { banners: [], error: "Supabase is not configured." };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("banners")
      .select("id, image_path, title, link, sort_order, is_active, created_at")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return { banners: [], error: "Unable to load banners." };
    }

    return {
      banners: (data ?? []).map((row) => ({
        id: row.id,
        imagePath: row.image_path,
        imageUrl: toPublicBannerUrl(env.url, row.image_path),
        title: row.title,
        link: row.link,
        sortOrder: row.sort_order,
        isActive: row.is_active,
        createdAt: row.created_at,
      })),
      error: null,
    };
  } catch {
    return { banners: [], error: "Unable to load banners." };
  }
}
