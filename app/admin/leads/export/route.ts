import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/guards";
import { buildCsvDocument } from "@/lib/admin/step8-utils";
import { getAllLeadsForExport } from "@/lib/data/admin-step8";
import { formatLeadReference } from "@/lib/leads/validation";

export const dynamic = "force-dynamic";

/**
 * Owner-only CSV export of leads.
 * Protects against spreadsheet formula injection via `buildCsvDocument`.
 */
export async function GET() {
  const session = await getAdminSession();
  if (session.status !== "authenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (session.profile.role !== "owner") {
    return NextResponse.json({ error: "Forbidden — owner only" }, { status: 403 });
  }

  const { leads, error } = await getAllLeadsForExport();
  if (error) {
    return NextResponse.json({ error }, { status: 500 });
  }

  const headers = [
    "Reference",
    "Type",
    "Status",
    "Name",
    "Phone",
    "Laptop",
    "Branch",
    "Budget",
    "Message",
    "Visit (IST)",
    "Hold Expires (IST)",
    "Follow-up Date",
    "Staff Note",
    "Created (IST)",
  ];

  const toIst = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
      : "";

  const rows = leads.map((l) => [
    formatLeadReference(l.id),
    l.type,
    l.status,
    l.name,
    l.phone,
    l.laptopLabel ?? "",
    l.branchName ?? "",
    l.budget ?? "",
    l.message ?? "",
    toIst(l.visitAt),
    toIst(l.holdExpiresAt),
    l.followUpOn ?? "",
    l.staffNote ?? "",
    toIst(l.createdAt),
  ]);

  const csv = buildCsvDocument(headers, rows);
  const dateStamp = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${dateStamp}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
