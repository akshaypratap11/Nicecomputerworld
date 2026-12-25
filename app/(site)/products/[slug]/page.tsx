import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { Badge, buttonVariants } from "@/components/ui";
import { ProductActions, ProductGallery } from "@/components/site";
import { STORE_PRODUCT_CATEGORY_LABELS } from "@/lib/catalog/store-products";
import { getStoreProductBySlug } from "@/lib/data/store-products";
import { getWhatsAppUrl } from "@/lib/site-config";

export const dynamic = "force-dynamic";

const STATUS_VARIANT = { in_stock: "accent", out_of_stock: "danger", coming_soon: "warning" } as const;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const result = await getStoreProductBySlug(slug);
  if (result.status !== "ok") return { title: "Product not found" };
  const { product } = result;
  const name = `${product.brand} ${product.model}`;
  const description = product.description?.trim() || `${name} specifications and in-store availability at NCworld.`;
  const image = product.photos[0]?.url;
  return { title: name, description, openGraph: { title: name, description, type: "website", images: image ? [{ url: image, alt: name }] : undefined } };
}

export default async function StoreProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await getStoreProductBySlug(slug);
  if (result.status === "not_found") notFound();
  if (result.status === "error") {
    return <section className="mx-auto max-w-6xl px-4 py-16"><div role="alert" className="max-w-lg rounded-[var(--radius-card)] border border-line bg-white p-6"><h1 className="font-display text-xl font-semibold text-ink">{result.message}</h1><Link href="/computers" className={buttonVariants({ variant: "primary", size: "sm", className: "mt-5" })}>Browse products</Link></div></section>;
  }

  const { product, branchAvailability } = result;
  const name = `${product.brand} ${product.model}`;
  const url = `${(process.env.NEXT_PUBLIC_SITE_URL?.trim() || "").replace(/\/+$/, "")}/products/${encodeURIComponent(product.slug)}`;
  const whatsApp = getWhatsAppUrl(`Hi, I would like to ask about the ${name}. Link: ${url}`);
  const catalogHref = product.category === "desktop_pc" ? "/computers" : `/led?type=${product.category}`;
  const galleryPhotos = product.photos.map(({ id, url: photoUrl, isMain }) => ({ id, url: photoUrl, isMain }));

  return (
    <div className="bg-bg pb-20">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-sm text-muted">
          <Link href="/" className="hover:text-ink">Home</Link><span aria-hidden="true">/</span><Link href={catalogHref} className="hover:text-ink">{STORE_PRODUCT_CATEGORY_LABELS[product.category]}</Link><span aria-hidden="true">/</span><span className="truncate font-medium text-ink" aria-current="page">{product.model}</span>
        </nav>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7"><ProductGallery photos={galleryPhotos} altBase={name} /></div>
          <section className="flex flex-col gap-5 lg:col-span-5" aria-labelledby="product-title">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold tracking-wider text-muted uppercase">{STORE_PRODUCT_CATEGORY_LABELS[product.category]} · {product.brand}</p><Badge variant={STATUS_VARIANT[product.availability]} size="sm" dot>{product.availability === "in_stock" ? "In stock" : product.availability === "out_of_stock" ? "Out of stock" : "Coming soon"}</Badge></div>
            <h1 id="product-title" className="font-display text-3xl font-bold tracking-tight text-ink">{product.model}</h1>
            <p className="rounded-[var(--radius-control)] border border-line bg-white px-4 py-3 text-sm font-medium text-ink">See it in person at our store. No online prices or checkout.</p>

            {Object.keys(product.extraSpecs).length > 0 ? (
              <dl className="grid grid-cols-1 gap-0 rounded-[var(--radius-card)] border border-line bg-white px-4">
                {Object.entries(product.extraSpecs).map(([label, value]) => <div key={label} className="grid grid-cols-2 gap-3 border-b border-line py-3 last:border-0"><dt className="text-sm text-muted">{label}</dt><dd className="text-right text-sm font-medium text-ink">{value}</dd></div>)}
              </dl>
            ) : null}

            {product.warranty ? <p className="flex items-center gap-2 text-sm text-muted"><ShieldCheck className="h-4 w-4" aria-hidden="true" />Warranty: {product.warranty}</p> : null}
            {branchAvailability.length ? <div className="rounded-[var(--radius-card)] border border-line bg-white p-4"><h2 className="text-xs font-semibold tracking-wider text-ink uppercase">Availability by branch</h2><ul className="mt-2 divide-y divide-line">{branchAvailability.map((branch) => <li key={branch.id} className="flex items-start justify-between gap-3 py-3"><span className="min-w-0"><span className="block text-sm font-medium text-ink">{branch.name}</span><span className="mt-0.5 block text-xs text-muted">{branch.address}</span></span><Badge variant={branch.inStock ? "accent" : "danger"} size="sm" dot>{branch.inStock ? "In stock" : "Out of stock"}</Badge></li>)}</ul></div> : null}

            <ProductActions
              laptopId={product.id}
              laptopName={name}
              isComingSoon={product.isComingSoon}
              isOutOfStock={product.availability === "out_of_stock"}
              branches={branchAvailability.map((branch) => ({
                branchId: branch.id,
                branchName: branch.name,
                address: branch.address,
                inStock: branch.inStock,
              }))}
              whatsAppUrl={whatsApp}
            />
          </section>
        </div>
        {product.description ? <section className="mt-12 border-t border-line pt-8"><h2 className="font-display text-xl font-semibold text-ink">Product details</h2><p className="mt-3 max-w-3xl whitespace-pre-line text-sm leading-6 text-muted">{product.description}</p></section> : null}
      </div>
    </div>
  );
}
