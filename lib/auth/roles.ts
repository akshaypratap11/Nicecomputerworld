import type { UserRole } from "@/types/database";

export type AdminResource =
  | "dashboard"
  | "stock"
  | "leads"
  | "customers"
  | "laptops"
  | "photos"
  | "banners"
  | "branches"
  | "profiles"
  | "reviews";

/**
 * Role permissions:
 * - owner: full access across all admin resources
 * - staff: dashboard, leads, customers, and stock (incl. serial units) only
 */
const ROLE_PERMISSIONS: Record<UserRole, readonly AdminResource[]> = {
  owner: [
    "dashboard",
    "stock",
    "leads",
    "customers",
    "laptops",
    "photos",
    "banners",
    "branches",
    "profiles",
    "reviews",
  ],
  staff: ["dashboard", "stock", "leads", "customers"],
};

export function hasAdminPermission(
  role: UserRole,
  resource: AdminResource
): boolean {
  return ROLE_PERMISSIONS[role].includes(resource);
}

export function getAllowedResources(role: UserRole): readonly AdminResource[] {
  return ROLE_PERMISSIONS[role];
}

export interface AdminNavItem {
  label: string;
  href: string;
  resource: AdminResource;
}

export const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  { label: "Overview", href: "/admin", resource: "dashboard" },
  { label: "Leads", href: "/admin/leads", resource: "leads" },
  { label: "Customers", href: "/admin/customers", resource: "customers" },
  { label: "Stock", href: "/admin/stock", resource: "stock" },
  { label: "Laptops", href: "/admin/laptops", resource: "laptops" },
  { label: "Computers", href: "/admin/products?category=desktop_pc", resource: "laptops" },
  { label: "LED Products", href: "/admin/products?category=led_tv", resource: "laptops" },
  { label: "Banners", href: "/admin/banners", resource: "banners" },
  { label: "Branches", href: "/admin/branches", resource: "branches" },
  { label: "Reviews", href: "/admin/reviews", resource: "reviews" },
  { label: "Staff", href: "/admin/profiles", resource: "profiles" },
];

export function getRoleLabel(role: UserRole): string {
  return role === "owner" ? "Owner" : "Staff";
}

/**
 * Allows only relative /admin paths to prevent open-redirect attacks.
 */
export function sanitizeAdminNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") {
    return "/admin";
  }
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/admin") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/admin/login")
  ) {
    return "/admin";
  }
  return trimmed;
}
