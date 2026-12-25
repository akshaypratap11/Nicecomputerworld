import type { Metadata } from "next";
import Link from "next/link";
import { Laptop } from "lucide-react";
import { Badge } from "@/components/ui";
import { requireAdmin } from "@/lib/auth/guards";
import {
  ADMIN_NAV_ITEMS,
  getRoleLabel,
  hasAdminPermission,
} from "@/lib/auth/roles";
import { siteConfig } from "@/lib/site-config";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await requireAdmin();
  const visibleNavItems = ADMIN_NAV_ITEMS.filter((item) =>
    hasAdminPermission(profile.role, item.resource)
  );
  const displayName = profile.full_name?.trim() || user.email || "Admin";

  return (
    <div className="flex min-h-svh flex-col bg-bg">
      <header className="sticky top-0 z-40 border-b border-line bg-white lg:pl-[264px]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/admin" className="inline-flex min-w-0 items-center gap-2.5 rounded-[var(--radius-control)] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:hidden">
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-ink text-white"
                aria-hidden="true"
              >
                <Laptop className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="truncate font-display text-sm font-semibold tracking-tight text-ink sm:text-base">
                {siteConfig.name} Admin
              </span>
            </Link>
            <span className="hidden font-display text-sm font-semibold tracking-tight text-ink lg:inline">
              Admin workspace
            </span>
            <Badge
              variant={profile.role === "owner" ? "accent" : "neutral"}
              size="sm"
              dot
            >
              {getRoleLabel(profile.role)}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden max-w-[240px] truncate text-xs text-muted sm:inline lg:hidden">
              {displayName}
            </span>
          </div>
        </div>

      </header>

      <AdminSidebar
        items={visibleNavItems}
        displayName={displayName}
        isOwner={hasAdminPermission(profile.role, "laptops")}
      />

      <main className="mt-12 w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:mt-0 lg:ml-[264px] lg:w-[calc(100%-264px)] lg:max-w-none lg:px-8 lg:py-10">
        {children}
      </main>
    </div>
  );
}
