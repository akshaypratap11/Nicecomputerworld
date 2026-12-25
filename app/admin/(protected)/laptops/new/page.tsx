import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { LaptopForm } from "@/components/admin/LaptopForm";
import { requireAdminPermission } from "@/lib/auth/guards";

export const metadata: Metadata = {
  title: "Add Laptop",
};

export const dynamic = "force-dynamic";

export default async function AdminNewLaptopPage() {
  await requireAdminPermission("laptops");

  return (
    <div className="flex flex-col gap-5">
      <Link
        href="/admin/laptops"
        className="inline-flex w-fit items-center gap-1 text-sm font-medium text-muted transition-colors hover:text-ink"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to laptops</span>
      </Link>

      <LaptopForm mode="create" />
    </div>
  );
}
