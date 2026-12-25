import type { Metadata } from "next";
import Link from "next/link";
import { Eye } from "lucide-react";
import {
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  buttonVariants,
} from "@/components/ui";
import { StockManager } from "@/components/admin/StockManager";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getRoleLabel } from "@/lib/auth/roles";
import { getAdminStockOverview } from "@/lib/data/admin-laptops";

export const metadata: Metadata = {
  title: "Stock & Serial Numbers",
};

export const dynamic = "force-dynamic";

export default async function AdminStockPage() {
  const { profile } = await requireAdminPermission("stock");
  const { laptops, error } = await getAdminStockOverview();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Stock &amp; serial numbers
          </h1>
          <p className="mt-1 text-sm text-muted">
            Update quantities per branch, add serial numbers, and mark units as
            sold ({getRoleLabel(profile.role)} access).
          </p>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : laptops.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-muted">
            No laptops in database yet.
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          {laptops.map((laptop) => (
            <Card key={laptop.id}>
              <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-line p-5">
                <div>
                  <p className="text-xs font-medium text-muted uppercase">
                    {laptop.brand}
                  </p>
                  <CardTitle className="mt-0.5 text-lg">
                    {laptop.model}
                  </CardTitle>
                </div>

                <div className="flex items-center gap-2">
                  <Badge
                    variant={laptop.isPublished ? "accent" : "outline"}
                    size="sm"
                    dot
                  >
                    {laptop.isPublished ? "Published" : "Draft"}
                  </Badge>
                  <Link
                    href={`/admin/laptops/${laptop.id}/preview`}
                    className={buttonVariants({ variant: "outline", size: "sm" })}
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Preview</span>
                  </Link>
                </div>
              </CardHeader>

              <CardContent className="p-5">
                <StockManager
                  laptopId={laptop.id}
                  initialStock={laptop.stock}
                  initialUnits={laptop.units}
                />
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
