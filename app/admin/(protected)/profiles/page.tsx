import type { Metadata } from "next";
import { StaffClient } from "@/components/admin/StaffClient";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminStaffProfiles } from "@/lib/data/admin-step8";

export const metadata: Metadata = {
  title: "Staff Accounts",
};

export const dynamic = "force-dynamic";

export default async function AdminProfilesPage() {
  const { user } = await requireAdminPermission("profiles");
  const { staff, error } = await getAdminStaffProfiles();

  return <StaffClient staff={staff} currentUserId={user.id} error={error} />;
}
