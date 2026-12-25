import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Profile, UserRole } from "@/types/database";
import { hasAdminPermission, type AdminResource } from "./roles";

export interface AuthenticatedAdmin {
  user: User;
  profile: Profile;
}

export type AdminSessionResult =
  | { status: "unconfigured" }
  | { status: "unauthenticated" }
  | { status: "no_profile"; user: User }
  | { status: "error"; message: string }
  | { status: "authenticated"; user: User; profile: Profile };

/**
 * Resolves the current admin session once per server render request.
 * Validates the user with Supabase Auth and requires a matching row in `profiles`.
 */
export const getAdminSession = cache(async (): Promise<AdminSessionResult> => {
  if (!isSupabaseConfigured()) {
    return { status: "unconfigured" };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return { status: "unauthenticated" };
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, full_name, role, is_disabled")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      return {
        status: "error",
        message: "Unable to verify admin profile. Please try again.",
      };
    }

    if (!profile || profile.is_disabled) {
      return { status: "no_profile", user };
    }

    return {
      status: "authenticated",
      user,
      profile,
    };
  } catch {
    return {
      status: "error",
      message: "Authentication service is temporarily unavailable.",
    };
  }
});

/**
 * Enforces an authenticated admin with a valid row in `profiles`.
 * Redirects unauthenticated or unauthorized users to /admin/login.
 */
export async function requireAdmin(): Promise<AuthenticatedAdmin> {
  const session = await getAdminSession();

  if (session.status === "unconfigured") {
    redirect("/admin/login?error=config");
  }

  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }

  if (session.status === "no_profile") {
    redirect("/admin/login?error=unauthorized");
  }

  if (session.status === "error") {
    throw new Error(session.message);
  }

  return {
    user: session.user,
    profile: session.profile,
  };
}

/**
 * Enforces that the current admin has one of the required roles.
 */
export async function requireAdminRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedAdmin> {
  const admin = await requireAdmin();

  if (!allowedRoles.includes(admin.profile.role)) {
    redirect("/admin?error=forbidden");
  }

  return admin;
}

/**
 * Enforces access to a specific admin resource according to ROLE_PERMISSIONS.
 */
export async function requireAdminPermission(
  resource: AdminResource
): Promise<AuthenticatedAdmin> {
  const admin = await requireAdmin();

  if (!hasAdminPermission(admin.profile.role, resource)) {
    redirect("/admin?error=forbidden");
  }

  return admin;
}
