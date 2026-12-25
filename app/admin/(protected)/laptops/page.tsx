import type { Metadata } from "next";
import { LaptopsListClient } from "@/components/admin/LaptopsListClient";
import { adminListParamsSchema } from "@/lib/admin/laptop-validation";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminLaptopList } from "@/lib/data/admin-laptops";

export const metadata: Metadata = {
  title: "Manage Laptops",
};

export const dynamic = "force-dynamic";

export default async function AdminLaptopsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdminPermission("laptops");
  const raw = await searchParams;
  const parsed = adminListParamsSchema.safeParse(raw);
  const params = parsed.success
    ? parsed.data
    : { q: "", brand: "", lowStock: false, page: 1 };

  const result = await getAdminLaptopList(params);

  return (
    <LaptopsListClient
      items={result.items}
      brands={result.brands}
      params={params}
      totalCount={result.totalCount}
      totalPages={result.totalPages}
      page={result.page}
      error={result.error}
    />
  );
}
