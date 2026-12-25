"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  Cpu,
  Image,
  Laptop,
  Menu,
  MessageSquareText,
  Monitor,
  Plus,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import type { AdminNavItem } from "@/lib/auth/roles";
import { siteConfig } from "@/lib/site-config";
import { LogoutButton } from "@/app/admin/(protected)/logout-button";

const NAV_ICONS = {
  Overview: BarChart3,
  Leads: ClipboardList,
  Customers: Users,
  Stock: Boxes,
  Laptops: Laptop,
  Computers: Cpu,
  "LED Products": Monitor,
  Banners: Image,
  Branches: Building2,
  Reviews: MessageSquareText,
  Staff: Users,
} as const;

export function AdminSidebar({
  items,
  displayName,
  isOwner,
}: {
  items: readonly AdminNavItem[];
  displayName: string;
  isOwner: boolean;
}) {
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();
  const [collapsed, setCollapsed] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  const renderNavigation = (mobile = false) => (
    <>
      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-5">
        <p className={cn("mb-3 px-3 text-[10px] font-semibold tracking-[0.16em] text-muted uppercase", collapsed && !mobile && "sr-only")}>
          Workspace
        </p>
        <ul className="flex flex-col gap-1">
          {items.map((item) => {
            const Icon = NAV_ICONS[item.label as keyof typeof NAV_ICONS] ?? BarChart3;
            const routePath = item.href.split("?")[0];
            const active = routePath === "/admin"
              ? pathname === routePath
              : pathname === routePath || pathname.startsWith(`${routePath}/`);

            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => mobile && setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  title={collapsed && !mobile ? item.label : undefined}
                  className={cn(
                    "group flex h-11 items-center gap-3 rounded-[var(--radius-control)] px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    active
                      ? "bg-ink text-white shadow-[var(--shadow-soft)]"
                      : "text-muted hover:bg-[#F4F4F5] hover:text-ink"
                  )}
                >
                  <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  <span className={cn("truncate", collapsed && !mobile && "sr-only")}>{item.label}</span>
                  {active && !collapsed ? <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>

        {isOwner ? (
          <div className={cn("mt-6 border-t border-line pt-5", collapsed && !mobile && "px-0")}>
            <p className={cn("mb-3 px-3 text-[10px] font-semibold tracking-[0.16em] text-muted uppercase", collapsed && !mobile && "sr-only")}>
              Quick action
            </p>
            <div className="flex flex-col gap-2">
              <Link
                href="/admin/laptops/new"
                onClick={() => mobile && setMobileOpen(false)}
                title={collapsed && !mobile ? "Add laptop" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-[var(--radius-control)] bg-ink px-3 text-sm font-semibold text-white transition-colors hover:bg-[#262626] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  collapsed && !mobile && "justify-center px-0"
                )}
              >
                <Plus className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className={cn("truncate", collapsed && !mobile && "sr-only")}>Add laptop</span>
              </Link>
              <Link
                href="/admin/products/new"
                onClick={() => mobile && setMobileOpen(false)}
                title={collapsed && !mobile ? "Add computer or LED" : undefined}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-[var(--radius-control)] border border-line bg-white px-3 text-sm font-semibold text-ink transition-colors hover:bg-[#F4F4F5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
                  collapsed && !mobile && "justify-center px-0"
                )}
              >
                <Monitor className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className={cn("truncate", collapsed && !mobile && "sr-only")}>Add computer / LED</span>
              </Link>
            </div>
          </div>
        ) : null}
      </nav>

      <div className="border-t border-line p-3">
        <div className={cn("mb-3 flex items-center gap-3 rounded-[var(--radius-control)] bg-[#F7F7F7] p-3", collapsed && !mobile && "justify-center px-1")}>
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white" aria-hidden="true">
            {displayName.trim().slice(0, 1).toUpperCase() || "A"}
          </span>
          <span className={cn("min-w-0 flex-1", collapsed && !mobile && "sr-only")}>
            <span className="block truncate text-xs font-semibold text-ink">{displayName}</span>
            <span className="block text-[10px] text-muted">Admin account</span>
          </span>
        </div>
        <div className={cn(collapsed && !mobile && "flex justify-center")}>
          <LogoutButton />
        </div>
      </div>
    </>
  );

  return (
    <>
      <div className="fixed inset-x-0 top-16 z-30 flex h-12 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-expanded={mobileOpen}
          aria-controls="admin-mobile-sidebar"
          className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-control)] border border-line px-3 text-sm font-medium text-ink hover:bg-[#F7F7F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
          <span>Admin menu</span>
        </button>
        <span className="truncate text-xs font-medium text-muted">{pathname === "/admin" ? "Overview" : items.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label ?? "Admin"}</span>
      </div>

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-line bg-white pt-4 transition-[width] duration-200 lg:flex",
          collapsed ? "w-[76px]" : "w-[264px]"
        )}
      >
        <div className={cn("flex h-12 items-center px-4", collapsed ? "justify-center" : "justify-between")}>
          <Link href="/admin" className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-ink text-white" aria-hidden="true">
              <Laptop className="h-[18px] w-[18px]" strokeWidth={1.8} />
            </span>
            <span className={cn("truncate font-display text-sm font-bold tracking-tight text-ink", collapsed && "sr-only")}>{siteConfig.name}</span>
          </Link>
          {!collapsed ? <span className="text-[10px] font-semibold tracking-wider text-muted uppercase">Admin</span> : null}
        </div>
        {renderNavigation()}
        <button
          type="button"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-3 top-7 inline-flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-muted shadow-[var(--shadow-soft)] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
        >
          {collapsed ? <ArrowRightToLine className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowLeftToLine className="h-3.5 w-3.5" aria-hidden="true" />}
        </button>
      </aside>

      <AnimatePresence>
        {mobileOpen ? (
          <div className="fixed inset-0 z-50 lg:hidden" role="presentation">
            <motion.button
              type="button"
              aria-label="Close admin menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.16 }}
              className="absolute inset-0 cursor-default bg-black/35"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              id="admin-mobile-sidebar"
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
              initial={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
              animate={prefersReducedMotion ? { opacity: 1 } : { x: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: prefersReducedMotion ? 0 : 0.2, ease: "easeOut" }}
              className="absolute inset-y-0 left-0 flex w-[min(84vw,300px)] flex-col border-r border-line bg-white shadow-[var(--shadow-elevated)]"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-4">
                <Link href="/admin" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 font-display text-sm font-bold text-ink">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] bg-ink text-white"><Laptop className="h-[18px] w-[18px]" aria-hidden="true" /></span>
                  {siteConfig.name} Admin
                </Link>
                <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close admin menu" className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-control)] text-muted hover:bg-[#F4F4F5] hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              {renderNavigation(true)}
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
