import type { Metadata } from "next";
import { StoreProductListing } from "@/components/site/StoreProductListing";
import { getStoreProducts } from "@/lib/data/store-products";

export const metadata: Metadata = {
  title: "Desktop Computers in Gajraula",
  description:
    "Browse desktop computers available at NCworld (Nice Computer World) Gajraula. Ask the store for details or in-store availability.",
  alternates: {
    canonical: "/computers",
  },
};
export const dynamic = "force-dynamic";

export default async function ComputersPage() {
  const result = await getStoreProducts(["desktop_pc"]);
  return <StoreProductListing title="Desktop computers" description="Explore desktop computers available for in-store inspection." categories={["desktop_pc"]} products={result.products} configured={result.configured} error={result.error} />;
}
