import type { Metadata } from "next";
import { LeadsClient } from "@/components/admin/LeadsClient";
import { leadsFilterSchema } from "@/lib/admin/step8-utils";
import { requireAdminPermission } from "@/lib/auth/guards";
import { getAdminLeadsList } from "@/lib/data/admin-step8";

export const metadata: Metadata = {
  title: "Leads",
};

export const dynamic = "force-dynamic";

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { profile } = await requireAdminPermission("leads");
  const raw = await searchParams;
  const parsed = leadsFilterSchema.safeParse(raw);
  const params = parsed.success
    ? parsed.data
    : {
        tab: "all" as const,
        q: "",
        status: "" as const,
        branch: "",
        date: "",
        dueToday: false,
        page: 1,
      };

  const result = await getAdminLeadsList(params);

  return (
    <LeadsClient
      items={result.items}
      branches={result.branches}
      params={params}
      totalCount={result.totalCount}
      totalPages={result.totalPages}
      page={result.page}
      isOwner={profile.role === "owner"}
      error={result.error}
    />
  );
}
