import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/types/database";
import { getSupabasePublicEnvOrNull } from "./env";

const LOGIN_PATH = "/admin/login";

function copyCookies(source: NextResponse, target: NextResponse): NextResponse {
  source.cookies.getAll().forEach((cookie) => {
    target.cookies.set(cookie);
  });
  return target;
}

function redirectToLogin(
  request: NextRequest,
  source: NextResponse,
  params?: Record<string, string>
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = LOGIN_PATH;
  url.search = "";

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }

  return copyCookies(source, NextResponse.redirect(url));
}

/**
 * Refreshes the Supabase session cookie and redirects unauthenticated requests
 * away from protected /admin routes. Full profile & role enforcement also runs
 * server-side inside layouts, pages, and actions.
 */
export async function updateAdminSession(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isLoginRoute = pathname === LOGIN_PATH;
  const env = getSupabasePublicEnvOrNull();

  let supabaseResponse = NextResponse.next({
    request,
  });

  if (!env) {
    if (isLoginRoute) {
      return supabaseResponse;
    }
    return redirectToLogin(request, supabaseResponse, { error: "config" });
  }

  const supabase = createServerClient<Database>(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, options);
        });
      },
    },
  });

  // Always verify user with Supabase Auth server — never trust getSession() on server.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isLoginRoute) {
    const nextPath = `${pathname}${search}`;
    return redirectToLogin(request, supabaseResponse, {
      next: nextPath,
    });
  }

  return supabaseResponse;
}
