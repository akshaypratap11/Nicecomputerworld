import { getSupabasePublicEnvOrNull } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/server";
import type { Branch } from "@/types/database";

export function isSampleBranch(branch: Pick<Branch, "name" | "address">): boolean {
  return (
    branch.name.trim().toLowerCase().startsWith("[sample]") ||
    branch.address.trim().toLowerCase().startsWith("[sample address")
  );
}

export async function getBranches(options: { includeSamples?: boolean } = {}): Promise<{
  branches: Branch[];
  configured: boolean;
  error: string | null;
}> {
  const env = getSupabasePublicEnvOrNull();
  if (!env) {
    return { branches: [], configured: false, error: null };
  }

  try {
    const supabase = createPublicClient();
    const { data, error } = await supabase
      .from("branches")
      .select("id, name, address, phone, map_url, timings")
      .order("name", { ascending: true });

    if (error) {
      return {
        branches: [],
        configured: true,
        error: "Unable to load store branches right now.",
      };
    }

    return {
      branches: options.includeSamples
        ? data ?? []
        : (data ?? []).filter((branch) => !isSampleBranch(branch)),
      configured: true,
      error: null,
    };
  } catch {
    return {
      branches: [],
      configured: true,
      error: "Unable to load store branches right now.",
    };
  }
}
