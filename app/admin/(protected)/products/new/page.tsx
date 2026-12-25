import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { StoreProductForm } from "@/components/admin/StoreProductForm";
import { STORE_PRODUCT_CATEGORIES, STORE_PRODUCT_CATEGORY_LABELS, storeProductCategorySchema } from "@/lib/catalog/store-products";
import { requireAdminPermission } from "@/lib/auth/guards";
import { buttonVariants } from "@/components/ui";

export const metadata: Metadata = { title: "Add Computer or LED Product" };
export const dynamic = "force-dynamic";

export default async function NewStoreProductPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  await requireAdminPermission("laptops");
  const params = await searchParams;
  const result = storeProductCategorySchema.safeParse(params.category);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/products" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />Back to products
      </Link>
      {result.success ? (
        <StoreProductForm mode="create" category={result.data} />
      ) : (
        <div className="max-w-2xl rounded-[var(--radius-card)] border border-line bg-white p-6">
          <h1 className="font-display text-xl font-semibold text-ink">Choose a category</h1>
          <p className="mt-1 text-sm text-muted">Select what you are adding. Category cannot be changed after creation.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {STORE_PRODUCT_CATEGORIES.map((item) => (
              <Link key={item} href={`/admin/products/new?category=${item}`} className={buttonVariants({ variant: "outline", size: "md" })}>
                {STORE_PRODUCT_CATEGORY_LABELS[item]}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
