"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit, Eye, EyeOff, Image as ImageIcon, Plus, Search, Trash2 } from "lucide-react";
import { Badge, Button, Input, Select, buttonVariants, useToast } from "@/components/ui";
import { STORE_PRODUCT_CATEGORIES, STORE_PRODUCT_CATEGORY_LABELS, type StoreProductCategory } from "@/lib/catalog/store-products";
import type { AdminStoreProduct } from "@/lib/data/admin-store-products";
import { deleteStoreProductAction, setStoreProductPublishedAction } from "@/app/admin/store-product-actions";

export function StoreProductsClient({
  items,
  category,
  query,
  error,
}: {
  items: AdminStoreProduct[];
  category: StoreProductCategory | "all";
  query: string;
  error: string | null;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [search, setSearch] = React.useState(query);

  const categoryHref = (next: StoreProductCategory | "all") => {
    const params = new URLSearchParams();
    if (next !== "all") params.set("category", next);
    if (query) params.set("q", query);
    return `/admin/products${params.size ? `?${params}` : ""}`;
  };

  const togglePublish = async (item: AdminStoreProduct) => {
    setBusyId(item.id);
    const result = await setStoreProductPublishedAction(item.id, !item.isPublished);
    setBusyId(null);
    if (!result.ok) {
      toast({ variant: "error", title: "Could not update product", description: result.error ?? "Please try again." });
      return;
    }
    toast({ variant: "accent", title: item.isPublished ? "Product unpublished" : "Product published" });
    router.refresh();
  };

  const removeProduct = async (item: AdminStoreProduct) => {
    if (!window.confirm(`Delete ${item.brand} ${item.model} and its photos?`)) return;
    setBusyId(item.id);
    const result = await deleteStoreProductAction(item.id);
    setBusyId(null);
    if (!result.ok) {
      toast({ variant: "error", title: "Could not delete product", description: result.error ?? "Please try again." });
      return;
    }
    toast({ variant: "default", title: "Product deleted" });
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">Inventory</p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">Computers &amp; LED products</h1>
          <p className="mt-1 text-sm text-muted">Desktop computers, LED TVs and monitors.</p>
        </div>
        <Link href={`/admin/products/new${category !== "all" ? `?category=${category}` : ""}`} className={buttonVariants({ variant: "primary", size: "md" })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add product</span>
        </Link>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Product categories">
        {(["all", ...STORE_PRODUCT_CATEGORIES] as const).map((value) => {
          const label = value === "all" ? "All products" : STORE_PRODUCT_CATEGORY_LABELS[value];
          const active = category === value;
          return (
            <Link key={value} href={categoryHref(value)} aria-current={active ? "page" : undefined} className={buttonVariants({ variant: active ? "primary" : "outline", size: "sm", className: "h-9" })}>
              {label}
            </Link>
          );
        })}
      </div>

      <form className="flex gap-2 rounded-[var(--radius-card)] border border-line bg-white p-3" onSubmit={(event) => { event.preventDefault(); const params = new URLSearchParams(); if (category !== "all") params.set("category", category); if (search.trim()) params.set("q", search.trim()); router.push(`/admin/products${params.size ? `?${params}` : ""}`); }}>
        <Input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search brand or model" aria-label="Search computer and LED products" leftIcon={<Search className="h-4 w-4" />} />
        <Button type="submit" variant="outline" size="md">Search</Button>
        <Select className="hidden sm:flex sm:w-52" aria-label="Filter category" value={category} onChange={(event) => router.push(categoryHref(event.target.value as StoreProductCategory | "all"))} options={[{ value: "all", label: "All categories" }, ...STORE_PRODUCT_CATEGORIES.map((item) => ({ value: item, label: STORE_PRODUCT_CATEGORY_LABELS[item] }))]} />
      </form>

      {error ? (
        <div role="alert" className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-[#FDECEC] p-5 text-sm text-[#991B1B]">{error}</div>
      ) : items.length === 0 ? (
        <div className="rounded-[var(--radius-card)] border border-line bg-white p-8 text-center sm:p-12">
          <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#F5F5F5] text-muted"><ImageIcon className="h-5 w-5" aria-hidden="true" /></span>
          <h2 className="mt-4 font-display text-lg font-semibold text-ink">No products here yet</h2>
          <p className="mt-1 text-sm text-muted">Add a real product, its photos and specs to start this category.</p>
          <Link href={`/admin/products/new${category !== "all" ? `?category=${category}` : ""}`} className={buttonVariants({ variant: "primary", size: "sm", className: "mt-5" })}><Plus className="h-4 w-4" aria-hidden="true" />Add product</Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className={`overflow-hidden rounded-[var(--radius-card)] border border-line bg-white ${busyId === item.id ? "opacity-60" : ""}`}>
              <div className="flex gap-4 p-4">
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[var(--radius-control)] border border-line bg-white">
                  {item.thumbnailUrl ? <Image src={item.thumbnailUrl} alt={`${item.brand} ${item.model}`} fill sizes="96px" className="object-contain p-2" /> : <div className="flex h-full items-center justify-center text-muted"><ImageIcon className="h-5 w-5" aria-hidden="true" /></div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap gap-1.5">
                    <Badge size="sm">{STORE_PRODUCT_CATEGORY_LABELS[item.category]}</Badge>
                    <Badge variant={item.isPublished ? "accent" : "outline"} size="sm" dot>{item.isPublished ? "Published" : "Not published"}</Badge>
                  </div>
                  <p className="mt-2 text-xs font-medium text-muted">{item.brand}</p>
                  <h2 className="truncate text-sm font-semibold text-ink">{item.model}</h2>
                  <p className="mt-1 text-xs text-muted">{item.totalStock} in store</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-line bg-[#FAFAFA] p-3">
                <Link href={`/admin/products/${item.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}><Edit className="h-3.5 w-3.5" aria-hidden="true" />Edit</Link>
                {item.isPublished ? <Link href={`/products/${encodeURIComponent(item.slug)}`} target="_blank" className={buttonVariants({ variant: "outline", size: "sm" })}><Eye className="h-3.5 w-3.5" aria-hidden="true" />View</Link> : null}
                <Button type="button" variant="outline" size="sm" loading={busyId === item.id} leftIcon={item.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} onClick={() => void togglePublish(item)}>{item.isPublished ? "Unpublish" : "Publish"}</Button>
                <Button type="button" variant="ghost" size="sm" disabled={busyId === item.id} leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => void removeProduct(item)}>Delete</Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
