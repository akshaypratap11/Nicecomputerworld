import type { NextRequest } from "next/server";
import { updateAdminSession } from "@/lib/supabase/proxy";

/**
 * Next.js 16 proxy entry point (replaces deprecated middleware.ts).
 * Runs before /admin routes to refresh Supabase auth cookies and guard access.
 */
export async function proxy(request: NextRequest) {
  return updateAdminSession(request);
}

export const config = {
  matcher: ["/admin/:path*"],
};
