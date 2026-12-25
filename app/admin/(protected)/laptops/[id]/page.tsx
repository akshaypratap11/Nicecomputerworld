import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { z } from "zod";
import { LaptopForm } from "@/components/admin/LaptopForm";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminLaptopDetail } from "@/lib/data/admin-laptops";

export const metadata: Metadata = {
  title: "Edit Laptop",
};

export const dynamic = "force-dynamic";

export default async function AdminEditLaptopPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPermission("laptops");
  const { id } = await params;

  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  const detail = await getAdminLaptopDetail(id);
  if (!detail.laptop) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/admin/laptops"
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to laptops</span>
      </Link>

      <LaptopForm
        mode="edit"
        initialLaptop={detail.laptop}
        initialPhotos={detail.photos}
        initialStock={detail.stock}
        initialUnits={detail.units}
      />
    </div>
  );
}
