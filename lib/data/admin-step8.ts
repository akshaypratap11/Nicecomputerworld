import "server-only";

import { LOW_STOCK_THRESHOLD } from "@/lib/admin/laptop-validation";
import {
  ADMIN_LEADS_PAGE_SIZE,
  getIstDayBoundsUtc,
  getTodayIstDateString,
  type LeadsFilterParams,
} from "@/lib/admin/step8-utils";
import { sanitizePostgrestSearch } from "@/lib/catalog/params";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type {
  Branch,
  LeadStatus,
  LeadType,
  UserRole,
} from "@/types/database";

export interface AdminLeadItem {
  id: string;
  type: LeadType;
  status: LeadStatus;
  name: string;
  phone: string;
  laptopId: string | null;
  laptopLabel: string | null;
  laptopTotalStock: number;
  branchId: string | null;
  branchName: string | null;
  budget: string | null;
  message: string | null;
  visitAt: string | null;
  holdExpiresAt: string | null;
  followUpOn: string | null;
  staffNote: string | null;
  createdAt: string;
  readyToNotify: boolean;
}

export interface DashboardSummary {
  newLeadsCount: number;
  todaysVisitsCount: number;
  activeHoldsCount: number;
  lowStockCount: number;
  latestLeads: AdminLeadItem[];
  error: string | null;
}

export interface CustomerSummary {
  phone: string;
  latestName: string;
  leadCount: number;
  latestStatus: LeadStatus;
  latestAt: string;
  leads: AdminLeadItem[];
}

export interface AdminReviewItem {
  id: string;
  name: string;
  rating: number;
  body: string | null;
  isApproved: boolean;
  createdAt: string;
  laptopLabel: string | null;
}

export interface AdminStaffItem {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  isDisabled: boolean;
}

function hydrateLeads(
  rows: Array<{
    id: string;
    type: LeadType;
    status: LeadStatus;
    name: string;
    phone: string;
    laptop_id: string | null;
    branch_id: string | null;
    budget: string | null;
    message: string | null;
    visit_at: string | null;
    hold_expires_at: string | null;
    follow_up_on: string | null;
    staff_note: string | null;
    created_at: string;
  }>,
  laptopById: Map<string, { label: string; totalStock: number }>,
  branchNameById: Map<string, string>
): AdminLeadItem[] {
  return rows.map((row) => {
    const laptop = row.laptop_id ? laptopById.get(row.laptop_id) : undefined;
    const totalStock = laptop?.totalStock ?? 0;
    const readyToNotify =
      row.type === "stock_alert" &&
      totalStock > 0 &&
      row.status !== "bought" &&
      row.status !== "closed";

    return {
      id: row.id,
      type: row.type,
      status: row.status,
      name: row.name,
      phone: row.phone,
      laptopId: row.laptop_id,
      laptopLabel: laptop?.label ?? null,
      laptopTotalStock: totalStock,
      branchId: row.branch_id,
      branchName: row.branch_id ? (branchNameById.get(row.branch_id) ?? null) : null,
      budget: row.budget,
      message: row.message,
      visitAt: row.visit_at,
      holdExpiresAt: row.hold_expires_at,
      followUpOn: row.follow_up_on,
      staffNote: row.staff_note,
      createdAt: row.created_at,
      readyToNotify,
    };
  });
}

async function loadLookupMaps(
  supabase: Awaited<ReturnType<typeof createClient>>
) {
  const [laptopsRes, branchesRes] = await Promise.all([
    supabase
      .from("laptops")
      .select("id, brand, model, laptop_stock ( quantity )"),
    supabase.from("branches").select("id, name").order("name", { ascending: true }),
  ]);

  const laptopById = new Map<string, { label: string; totalStock: number }>();
  for (const l of laptopsRes.data ?? []) {
    const totalStock = (l.laptop_stock ?? []).reduce(
      (sum, entry) => sum + (entry.quantity ?? 0),
      0
    );
    laptopById.set(l.id, { label: `${l.brand} ${l.model}`, totalStock });
  }

  const branchNameById = new Map<string, string>(
    (branchesRes.data ?? []).map((b) => [b.id, b.name])
  );

  return { laptopById, branchNameById };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const supabase = await createClient();
  const todayIst = getTodayIstDateString();
  const { startIso, endIso } = getIstDayBoundsUtc(todayIst);
  const nowIso = new Date().toISOString();

  const [newLeadsRes, visitsRes, holdsRes, laptopsRes, latestRes, maps] =
    await Promise.all([
      supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("status", "new"),
      supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("type", "visit")
        .gte("visit_at", startIso)
        .lte("visit_at", endIso),
      supabase
        .from("leads")
        .select("id", { count: "exact", head: true })
        .eq("type", "hold")
        .in("status", ["new", "contacted", "visit"])
        .gt("hold_expires_at", nowIso),
      supabase
        .from("laptops")
        .select("id, laptop_stock ( quantity )"),
      supabase
        .from("leads")
        .select(
          "id, type, status, name, phone, laptop_id, branch_id, budget, message, visit_at, hold_expires_at, follow_up_on, staff_note, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(10),
      loadLookupMaps(supabase),
    ]);

  if (latestRes.error) {
    return {
      newLeadsCount: 0,
      todaysVisitsCount: 0,
      activeHoldsCount: 0,
      lowStockCount: 0,
      latestLeads: [],
      error: "Unable to load dashboard metrics.",
    };
  }

  const lowStockCount = (laptopsRes.data ?? []).filter((l) => {
    const qty = (l.laptop_stock ?? []).reduce((sum, s) => sum + (s.quantity ?? 0), 0);
    return qty <= LOW_STOCK_THRESHOLD;
  }).length;

  return {
    newLeadsCount: newLeadsRes.count ?? 0,
    todaysVisitsCount: visitsRes.count ?? 0,
    activeHoldsCount: holdsRes.count ?? 0,
    lowStockCount,
    latestLeads: hydrateLeads(
      latestRes.data ?? [],
      maps.laptopById,
      maps.branchNameById
    ),
    error: null,
  };
}

export async function getAdminLeadsList(params: LeadsFilterParams): Promise<{
  items: AdminLeadItem[];
  branches: Branch[];
  totalCount: number;
  totalPages: number;
  page: number;
  error: string | null;
}> {
  const supabase = await createClient();
  const todayIst = getTodayIstDateString();

  let query = supabase
    .from("leads")
    .select(
      "id, type, status, name, phone, laptop_id, branch_id, budget, message, visit_at, hold_expires_at, follow_up_on, staff_note, created_at",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (params.tab !== "all") {
    query = query.eq("type", params.tab);
  }
  if (params.status) {
    query = query.eq("status", params.status);
  }
  if (params.branch) {
    query = query.eq("branch_id", params.branch);
  }
  if (params.date) {
    const { startIso, endIso } = getIstDayBoundsUtc(params.date);
    query = query.gte("created_at", startIso).lte("created_at", endIso);
  }
  if (params.dueToday) {
    query = query
      .eq("follow_up_on", todayIst)
      .not("status", "in", "(bought,closed)");
  }

  const safeQ = sanitizePostgrestSearch(params.q);
  if (safeQ) {
    const pattern = `%${safeQ}%`;
    query = query.or(`name.ilike.${pattern},phone.ilike.${pattern}`);
  }

  const from = (params.page - 1) * ADMIN_LEADS_PAGE_SIZE;
  const to = from + ADMIN_LEADS_PAGE_SIZE - 1;

  const [leadsRes, branchesRes, maps] = await Promise.all([
    query.range(from, to),
    supabase.from("branches").select("*").order("name", { ascending: true }),
    loadLookupMaps(supabase),
  ]);

  if (leadsRes.error) {
    return {
      items: [],
      branches: branchesRes.data ?? [],
      totalCount: 0,
      totalPages: 0,
      page: 1,
      error: "Unable to load leads.",
    };
  }

  const totalCount = leadsRes.count ?? 0;
  const totalPages =
    totalCount === 0 ? 0 : Math.ceil(totalCount / ADMIN_LEADS_PAGE_SIZE);
  const page = totalCount === 0 ? 1 : Math.min(params.page, totalPages);

  return {
    items: hydrateLeads(
      leadsRes.data ?? [],
      maps.laptopById,
      maps.branchNameById
    ),
    branches: branchesRes.data ?? [],
    totalCount,
    totalPages,
    page,
    error: null,
  };
}

export async function getCustomersGrouped(searchQuery: string): Promise<{
  customers: CustomerSummary[];
  error: string | null;
}> {
  const supabase = await createClient();
  let query = supabase
    .from("leads")
    .select(
      "id, type, status, name, phone, laptop_id, branch_id, budget, message, visit_at, hold_expires_at, follow_up_on, staff_note, created_at"
    )
    .order("created_at", { ascending: false })
    .limit(500);

  const safeQ = sanitizePostgrestSearch(searchQuery);
  if (safeQ) {
    const pattern = `%${safeQ}%`;
    query = query.or(`name.ilike.${pattern},phone.ilike.${pattern}`);
  }

  const [leadsRes, maps] = await Promise.all([query, loadLookupMaps(supabase)]);

  if (leadsRes.error) {
    return { customers: [], error: "Unable to load customers." };
  }

  const hydrated = hydrateLeads(
    leadsRes.data ?? [],
    maps.laptopById,
    maps.branchNameById
  );

  const byPhone = new Map<string, AdminLeadItem[]>();
  for (const lead of hydrated) {
    if (!byPhone.has(lead.phone)) byPhone.set(lead.phone, []);
    byPhone.get(lead.phone)!.push(lead);
  }

  const customers: CustomerSummary[] = Array.from(byPhone.entries()).map(
    ([phone, leads]) => ({
      phone,
      latestName: leads[0].name,
      leadCount: leads.length,
      latestStatus: leads[0].status,
      latestAt: leads[0].createdAt,
      leads,
    })
  );

  return { customers, error: null };
}

export async function getAllLeadsForExport(): Promise<{
  leads: AdminLeadItem[];
  error: string | null;
}> {
  const supabase = await createClient();
  const [leadsRes, maps] = await Promise.all([
    supabase
      .from("leads")
      .select(
        "id, type, status, name, phone, laptop_id, branch_id, budget, message, visit_at, hold_expires_at, follow_up_on, staff_note, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(5000),
    loadLookupMaps(supabase),
  ]);

  if (leadsRes.error) {
    return { leads: [], error: "Unable to export leads." };
  }

  return {
    leads: hydrateLeads(
      leadsRes.data ?? [],
      maps.laptopById,
      maps.branchNameById
    ),
    error: null,
  };
}

export async function getAdminReviews(): Promise<{
  reviews: AdminReviewItem[];
  error: string | null;
}> {
  const supabase = await createClient();
  const [reviewsRes, laptopsRes] = await Promise.all([
    supabase
      .from("reviews")
      .select("id, laptop_id, name, rating, body, is_approved, created_at")
      .order("created_at", { ascending: false }),
    supabase.from("laptops").select("id, brand, model"),
  ]);

  if (reviewsRes.error) {
    return { reviews: [], error: "Unable to load reviews." };
  }

  const laptopLabelById = new Map(
    (laptopsRes.data ?? []).map((l) => [l.id, `${l.brand} ${l.model}`])
  );

  return {
    reviews: (reviewsRes.data ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      rating: r.rating,
      body: r.body,
      isApproved: r.is_approved,
      createdAt: r.created_at,
      laptopLabel: r.laptop_id ? (laptopLabelById.get(r.laptop_id) ?? null) : null,
    })),
    error: null,
  };
}

export async function getAdminStaffProfiles(): Promise<{
  staff: AdminStaffItem[];
  error: string | null;
}> {
  try {
    const admin = createAdminClient();
    const [profilesRes, usersRes] = await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, role, is_disabled")
        .order("role", { ascending: true })
        .order("full_name", { ascending: true }),
      admin.auth.admin.listUsers({ perPage: 200 }),
    ]);

    if (profilesRes.error) {
      return { staff: [], error: "Unable to load staff profiles." };
    }

    const emailById = new Map<string, string>();
    for (const u of usersRes.data?.users ?? []) {
      if (u.email) emailById.set(u.id, u.email);
    }

    return {
      staff: (profilesRes.data ?? []).map((p) => ({
        id: p.id,
        email: emailById.get(p.id) ?? "Unknown email",
        fullName: p.full_name,
        role: p.role,
        isDisabled: p.is_disabled,
      })),
      error: null,
    };
  } catch {
    return {
      staff: [],
      error:
        "Staff management requires SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    };
  }
}
