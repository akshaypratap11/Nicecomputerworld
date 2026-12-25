import type { Metadata } from "next";
import { BranchesClient } from "@/components/admin/BranchesClient";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getBranches } from "@/lib/data/branches";

export const metadata: Metadata = {
  title: "Branches & Timings",
};

export const dynamic = "force-dynamic";

export default async function AdminBranchesPage() {
  await requireAdminPermission("branches");
  const { branches, error } = await getBranches({ includeSamples: true });

  return <BranchesClient initialBranches={branches} error={error} />;
}
