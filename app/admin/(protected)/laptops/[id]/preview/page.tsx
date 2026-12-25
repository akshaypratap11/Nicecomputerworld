import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { Badge, buttonVariants } from "@/components/ui";
import { ProductGallery } from "@/components/site";
import {
  buildSpecGroups,
  extractGenerationFromExtraSpecs,
} from "@/lib/catalog/spec-utils";
import { requireAdmin } from "@/lib/auth/guards";
import { getAdminLaptopDetail } from "@/lib/data/admin-laptops";

export const metadata: Metadata = {
  title: "Laptop Preview (Staff Only)",
};

export const dynamic = "force-dynamic";

export default async function AdminLaptopPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Accessible to staff and owner only — never visible publicly.
  const { profile } = await requireAdmin();
  const { id } = await params;

  if (!z.string().uuid().safeParse(id).success) {
    notFound();
  }

  const detail = await getAdminLaptopDetail(id);
  if (!detail.laptop) {
    notFound();
  }

  const { laptop, photos, stock } = detail;
  const specGroups = buildSpecGroups({
    processor: laptop.processor,
    generation: extractGenerationFromExtraSpecs(laptop.extra_specs),
    ramGb: laptop.ram_gb,
    graphics: laptop.graphics,
    screenInch: laptop.screen_inch,
    storageGb: laptop.storage_gb,
    storageType: laptop.storage_type,
    battery: laptop.battery,
    weightKg: laptop.weight_kg,
    color: laptop.color,
    os: laptop.os,
    warranty: laptop.warranty,
  });

  const galleryPhotos = photos.map((p) => ({
    id: p.id,
    url: p.url,
    isMain: p.isMain,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] border border-[#EED9AE] bg-[#FDF6E7] px-4 py-3 text-sm text-[#854D0E]">
        <div className="flex items-center gap-2">
          <Badge variant="warning" size="sm">
            Staff preview only
          </Badge>
          <span>
            Status: <strong>{laptop.is_published ? "Published" : "Draft (hidden publicly)"}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {profile.role === "owner" ? (
            <Link
              href={`/admin/laptops/${laptop.id}`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to edit</span>
            </Link>
          ) : (
            <Link
              href="/admin/stock"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to stock</span>
            </Link>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ProductGallery
            photos={galleryPhotos}
            altBase={`${laptop.brand} ${laptop.model}`}
          />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-5">
          <div>
            <p className="text-xs font-semibold tracking-wider text-muted uppercase">
              {laptop.brand}
            </p>
            <h1 className="mt-1 font-display text-2xl font-semibold text-ink sm:text-3xl">
              {laptop.model}
            </h1>
          </div>

          {laptop.warranty ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <ShieldCheck className="h-4 w-4 text-accent" aria-hidden="true" />
              <span>Warranty: {laptop.warranty}</span>
            </p>
          ) : null}

          {stock.length > 0 ? (
            <div className="rounded-[var(--radius-card)] border border-line bg-surface p-4">
              <p className="text-xs font-semibold tracking-wider text-ink uppercase">
                Branch availability (preview)
              </p>
              <ul className="mt-2.5 flex flex-col gap-2 text-sm">
                {stock.map((s) => (
                  <li key={s.branchId} className="flex items-center justify-between">
                    <span className="text-ink">{s.branchName}</span>
                    <Badge
                      variant={s.quantity > 0 ? "accent" : "danger"}
                      size="sm"
                      dot
                    >
                      {s.quantity > 0 ? "In stock" : "Out of stock"}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>

      {specGroups.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {specGroups.map((group) => (
            <div
              key={group.title}
              className="overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface"
            >
              <h2 className="border-b border-line bg-[#F6F5F1] px-4 py-2.5 text-xs font-semibold tracking-wider text-ink uppercase">
                {group.title}
              </h2>
              <dl className="divide-y divide-line">
                {group.rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex justify-between gap-4 px-4 py-2.5 text-sm"
                  >
                    <dt className="text-muted">{row.label}</dt>
                    <dd className="font-medium text-ink">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
