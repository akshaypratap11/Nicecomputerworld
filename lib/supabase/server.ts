import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/**
 * Stateless public Supabase client for anonymous/public storefront reads.
 * Never reads auth cookies or triggers token refreshes, preventing
 * AuthApiError rate limits on public pages when stale cookies exist.
 */
export function createPublicClient() {
  const { url, anonKey } = getSupabasePublicEnv();
  return createSupabaseClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Per-request cookie-aware Supabase client for authenticated Server Components,
 * Server Actions, and Route Handlers. Cached per request via React `cache()`.
 */
export const createClient = cache(async () => {
  const { url, anonKey } = getSupabasePublicEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where mutating cookies is not allowed.
          // proxy.ts handles refreshing session cookies before rendering.
        }
      },
    },
  });
});
