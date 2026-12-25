import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { StoreProductForm } from "@/components/admin/StoreProductForm";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminStoreProductDetail } from "@/lib/data/admin-store-products";

export const metadata: Metadata = { title: "Edit Computer or LED Product" };
export const dynamic = "force-dynamic";

export default async function EditStoreProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdminPermission("laptops");
  const { id } = await params;
  const detail = await getAdminStoreProductDetail(id);
  if (!detail.product) notFound();

  return (
    <div className="flex flex-col gap-5">
      <Link href="/admin/products" className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted hover:text-ink">
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />Back to products
      </Link>
      {detail.error ? <p role="alert" className="text-sm text-[#991B1B]">{detail.error}</p> : null}
      <StoreProductForm
        mode="edit"
        category={detail.product.category}
        product={detail.product}
        initialPhotos={detail.photos}
        initialStock={detail.branches}
        initialUnits={detail.units}
      />
    </div>
  );
}
