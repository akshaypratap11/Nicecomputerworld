import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/laptops`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/computers`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/led`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.85,
    },
    {
      url: `${siteUrl}/visit`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/hold-policy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  if (!isSupabaseConfigured()) {
    return staticRoutes;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("laptops")
      .select("slug, product_category, created_at")
      .eq("is_published", true)
      .not("model", "ilike", "[SAMPLE]%")
      .order("created_at", { ascending: false });

    if (error || !data) {
      return staticRoutes;
    }

    const productRoutes: MetadataRoute.Sitemap = data.map((row) => {
      const path =
        row.product_category === "laptop"
          ? `/laptops/${encodeURIComponent(row.slug)}`
          : `/products/${encodeURIComponent(row.slug)}`;

      return {
        url: `${siteUrl}${path}`,
        lastModified: row.created_at ? new Date(row.created_at) : now,
        changeFrequency: "weekly",
        priority: 0.75,
      };
    });

    return [...staticRoutes, ...productRoutes];
  } catch {
    return staticRoutes;
  }
}
