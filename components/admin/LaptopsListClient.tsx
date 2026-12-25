"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Badge, Button, Input, Select, buttonVariants, useToast } from "@/components/ui";
import {
  deleteLaptopAction,
  duplicateLaptopAction,
  setLaptopPublishedAction,
} from "@/app/admin/laptop-actions";
import {
  LOW_STOCK_THRESHOLD,
  type AdminListParams,
} from "@/lib/admin/laptop-validation";
import type { AdminLaptopListItem } from "@/lib/data/admin-laptops";
import { cn } from "@/lib/cn";

export interface LaptopsListClientProps {
  items: AdminLaptopListItem[];
  brands: string[];
  params: AdminListParams;
  totalCount: number;
  totalPages: number;
  page: number;
  error: string | null;
}

function buildAdminHref(params: AdminListParams): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.brand) sp.set("brand", params.brand);
  if (params.lowStock) sp.set("lowStock", "1");
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/admin/laptops?${qs}` : "/admin/laptops";
}

export function LaptopsListClient({
  items,
  brands,
  params,
  totalCount,
  totalPages,
  page,
  error,
}: LaptopsListClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [searchText, setSearchText] = React.useState(params.q);

  const navigate = (next: AdminListParams) => {
    router.push(buildAdminHref(next));
  };

  const handleDuplicate = async (id: string) => {
    setBusyId(id);
    const res = await duplicateLaptopAction(id);
    setBusyId(null);
    if (!res.ok || !res.data) {
      toast({
        variant: "error",
        title: "Could not duplicate",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    toast({
      variant: "accent",
      title: "Laptop duplicated",
      description: "Specs copied without photos, stock, or serials.",
    });
    router.push(`/admin/laptops/${res.data.id}`);
  };

  const handleTogglePublish = async (item: AdminLaptopListItem) => {
    setBusyId(item.id);
    const res = await setLaptopPublishedAction(item.id, !item.isPublished);
    setBusyId(null);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not update status",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    toast({
      variant: "accent",
      title: !item.isPublished ? "Laptop published" : "Laptop unpublished",
    });
    router.refresh();
  };

  const handleDelete = async (item: AdminLaptopListItem) => {
    if (!window.confirm(`Delete ${item.brand} ${item.model} and all its photos?`)) {
      return;
    }
    setBusyId(item.id);
    const res = await deleteLaptopAction(item.id);
    setBusyId(null);
    if (!res.ok) {
      toast({
        variant: "error",
        title: "Could not delete",
        description: res.error ?? "Please try again.",
      });
      return;
    }
    toast({ variant: "default", title: "Laptop deleted" });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Laptops
          </h1>
          <p className="mt-1 text-sm text-muted">
            {totalCount} {totalCount === 1 ? "laptop" : "laptops"} in catalog
          </p>
        </div>

        <Link
          href="/admin/laptops/new"
          className={buttonVariants({ variant: "primary", size: "md" })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add laptop</span>
        </Link>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col gap-3 rounded-[var(--radius-card)] border border-line bg-surface p-4 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            navigate({ ...params, q: searchText.trim(), page: 1 });
          }}
          className="flex flex-1 gap-2"
        >
          <Input
            type="search"
            placeholder="Search brand, model, or slug"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
          <Button type="submit" variant="outline" size="md">
            Search
          </Button>
        </form>

        <div className="w-full sm:w-44">
          <Select
            aria-label="Filter by brand"
            value={params.brand}
            onChange={(e) =>
              navigate({ ...params, brand: e.target.value, page: 1 })
            }
            options={[
              { value: "", label: "All brands" },
              ...brands.map((b) => ({ value: b, label: b })),
            ]}
          />
        </div>

        <label className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-line bg-bg px-3 text-sm text-ink">
          <input
            type="checkbox"
            checked={params.lowStock}
            onChange={(e) =>
              navigate({ ...params, lowStock: e.target.checked, page: 1 })
            }
            className="h-4 w-4 rounded border-line accent-[#0F5C4D]"
          />
          <span>Low stock (≤{LOW_STOCK_THRESHOLD})</span>
        </label>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]"
        >
          {error}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-8 text-center">
          <p className="font-display text-lg font-semibold text-ink">
            No laptops found
          </p>
          <p className="mt-1 text-sm text-muted">
            Adjust your filters or add a laptop.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[var(--radius-card)] border border-line bg-surface">
          <table className="w-full min-w-[740px] text-left text-sm">
            <thead className="border-b border-line bg-[#F6F5F1] text-xs font-semibold text-muted uppercase">
              <tr>
                <th className="px-4 py-3">Laptop</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {items.map((item) => {
                const isBusy = busyId === item.id;
                const isLow = item.totalStock <= LOW_STOCK_THRESHOLD;
                return (
                  <tr
                    key={item.id}
                    className={cn(isBusy && "opacity-60")}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border border-line bg-[#F4F3EF]">
                          {item.thumbnailUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={item.thumbnailUrl}
                              alt={`${item.brand} ${item.model}`}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <ImageIcon
                              className="h-4 w-4 text-muted"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-muted uppercase">
                            {item.brand}
                          </p>
                          <p className="truncate font-medium text-ink">
                            {item.model}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          item.totalStock === 0
                            ? "danger"
                            : isLow
                              ? "warning"
                              : "neutral"
                        }
                        size="sm"
                      >
                        {item.totalStock} in store
                      </Badge>
                    </td>

                    <td className="px-4 py-3">
                      <Badge
                        variant={item.isPublished ? "accent" : "outline"}
                        size="sm"
                        dot
                      >
                        {item.isPublished ? "Published" : "Not published"}
                      </Badge>
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin/laptops/${item.id}`}
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                            className: "h-9 px-2.5",
                          })}
                        >
                          <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Link>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          className="h-9 px-2.5"
                          onClick={() => void handleDuplicate(item.id)}
                          aria-label={`Duplicate ${item.model}`}
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isBusy}
                          className="h-9 px-2.5"
                          onClick={() => void handleTogglePublish(item)}
                        >
                          {item.isPublished ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Unpublish</span>
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Publish</span>
                            </>
                          )}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          className="h-9 px-2.5 text-[#991B1B] hover:bg-[#FDECEC]"
                          onClick={() => void handleDelete(item)}
                          aria-label={`Delete ${item.model}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-2">
          <Link
            href={buildAdminHref({ ...params, page: Math.max(1, page - 1) })}
            aria-disabled={page <= 1}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              page <= 1 && "pointer-events-none opacity-45"
            )}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </Link>
          <span className="px-3 text-sm text-muted">
            Page {page} of {totalPages}
          </span>
          <Link
            href={buildAdminHref({
              ...params,
              page: Math.min(totalPages, page + 1),
            })}
            aria-disabled={page >= totalPages}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              page >= totalPages && "pointer-events-none opacity-45"
            )}
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </div>
  );
}
