import type { Metadata } from "next";
import { CatalogView } from "@/components/site";
import { parseCatalogParams } from "@/lib/catalog/params";
import { getCatalogData } from "@/lib/data/catalog";

export const metadata: Metadata = {
  title: "Laptops in Gajraula",
  description:
    "Browse in-store laptops at NCworld (Nice Computer World) Gajraula by brand, use, processor, RAM, storage, screen size, and availability.",
  alternates: {
    canonical: "/laptops",
  },
};

export const dynamic = "force-dynamic";

export default async function LaptopsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const rawParams = await searchParams;
  const params = parseCatalogParams(rawParams);
  const result = await getCatalogData(params);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || undefined;

  return (
    <CatalogView
      params={params}
      laptops={result.laptops}
      totalCount={result.totalCount}
      totalPages={result.totalPages}
      page={result.page}
      options={result.options}
      configured={result.configured}
      error={result.error}
      siteUrl={siteUrl}
    />
  );
}
