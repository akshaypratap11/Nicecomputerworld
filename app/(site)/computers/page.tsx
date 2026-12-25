import type { Metadata } from "next";
import { StoreProductListing } from "@/components/site/StoreProductListing";
import { getStoreProducts } from "@/lib/data/store-products";

export const metadata: Metadata = {
  title: "Desktop Computers",
  description: "Browse desktop computers available at NCworld. Ask the store for details or availability.",
};
export const dynamic = "force-dynamic";

export default async function ComputersPage() {
  const result = await getStoreProducts(["desktop_pc"]);
  return <StoreProductListing title="Desktop computers" description="Explore desktop computers available for in-store inspection." categories={["desktop_pc"]} products={result.products} configured={result.configured} error={result.error} />;
}
