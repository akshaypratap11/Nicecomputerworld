import type { Metadata } from "next";
import { StoreProductListing } from "@/components/site/StoreProductListing";
import { STORE_PRODUCT_CATEGORIES, storeProductCategorySchema } from "@/lib/catalog/store-products";
import { getStoreProducts } from "@/lib/data/store-products";

export const metadata: Metadata = {
  title: "LED TVs & Monitors in Gajraula",
  description:
    "Browse LED televisions and monitors available at NCworld (Nice Computer World) Gajraula. Ask the store for product details.",
  alternates: {
    canonical: "/led",
  },
};
export const dynamic = "force-dynamic";

export default async function LedProductsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const params = await searchParams;
  const parsed = storeProductCategorySchema.safeParse(params.type);
  const categories = parsed.success && (parsed.data === "led_tv" || parsed.data === "monitor")
    ? [parsed.data]
    : ["led_tv", "monitor"] as const;
  const title = categories.length === 1
    ? categories[0] === "led_tv" ? "LED TVs" : "LED monitors"
    : "LED TVs & monitors";
  const result = await getStoreProducts(categories);

  return <StoreProductListing title={title} description="Explore LED televisions and monitors available for in-store inspection." categories={STORE_PRODUCT_CATEGORIES.filter((category) => category === "led_tv" || category === "monitor")} products={result.products} configured={result.configured} error={result.error} />;
}
