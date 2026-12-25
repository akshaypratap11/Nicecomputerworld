import type { Metadata } from "next";
import { StoreProductsClient } from "@/components/admin/StoreProductsClient";
import { storeProductCategorySchema } from "@/lib/catalog/store-products";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminStoreProducts } from "@/lib/data/admin-store-products";

export const metadata: Metadata = { title: "Computers & LED Products" };
export const dynamic = "force-dynamic";

export default async function AdminStoreProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  await requireAdminPermission("laptops");
  const params = await searchParams;
  const categoryParsed = storeProductCategorySchema.safeParse(params.category);
  const category = params.category === "all" || !params.category
    ? "all"
    : categoryParsed.success ? categoryParsed.data : "all";
  const result = await getAdminStoreProducts({
    category: category === "all" ? undefined : category,
    q: params.q?.trim() ?? "",
  });

  return (
    <StoreProductsClient
      items={result.items}
      category={category}
      query={params.q?.trim() ?? ""}
      error={result.error}
    />
  );
}
