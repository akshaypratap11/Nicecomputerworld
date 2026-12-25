import type { Metadata } from "next";
import { BannersClient } from "@/components/admin/BannersClient";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAllBannersForAdmin } from "@/lib/data/banners";

export const metadata: Metadata = {
  title: "Home Page Banners",
};

export const dynamic = "force-dynamic";

export default async function AdminBannersPage() {
  await requireAdminPermission("banners");
  const { banners, error } = await getAllBannersForAdmin();

  return <BannersClient initialBanners={banners} error={error} />;
}
