import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { STORE_PRODUCT_CATEGORY_LABELS, type StoreProductCategory } from "@/lib/catalog/store-products";
import { getWhatsAppUrl } from "@/lib/site-config";
import type { StoreProduct } from "@/lib/data/store-products";
import { StoreProductCard } from "./StoreProductCard";

export function StoreProductListing({
  title,
  description,
  categories,
  products,
  configured,
  error,
}: {
  title: string;
  description: string;
  categories: readonly StoreProductCategory[];
  products: StoreProduct[];
  configured: boolean;
  error: string | null;
}) {
  const whatsApp = getWhatsAppUrl(`Hi, I would like to ask about ${title.toLowerCase()} available at your store.`);

  return (
    <div className="min-h-[55svh] bg-bg">
      <section className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">NCworld store</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted sm:text-base">{description}</p>
          {categories.length > 1 ? (
            <nav aria-label="LED product types" className="mt-5 flex flex-wrap gap-2">
              {categories.map((category) => <Link key={category} href={`/led?type=${category}`} className={buttonVariants({ variant: "outline", size: "sm" })}>{STORE_PRODUCT_CATEGORY_LABELS[category]}</Link>)}
              <Link href="/led" className={buttonVariants({ variant: "outline", size: "sm" })}>All LED products</Link>
            </nav>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-9 lg:px-8">
        {error ? (
          <div role="alert" className="rounded-[var(--radius-card)] border border-[#F3C6C6] bg-white p-6 text-sm text-[#991B1B]">{error}</div>
        ) : products.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:gap-5">
            {products.map((product) => <StoreProductCard key={product.id} product={product} />)}
          </div>
        ) : (
          <div className="rounded-[var(--radius-card)] border border-line bg-white p-8 text-center sm:p-12">
            <h2 className="font-display text-xl font-semibold text-ink">{configured ? `No ${title.toLowerCase()} published yet` : "Catalog is being prepared"}</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{configured ? "When products are added and published, they will appear here with real photos and specifications." : "Please check back soon or contact our store."}</p>
            <a href={whatsApp} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "primary", size: "sm", className: "mt-5" })}><MessageCircle className="h-4 w-4" aria-hidden="true" />Ask on WhatsApp</a>
          </div>
        )}
      </section>
    </div>
  );
}
