import type { SupabaseClient as BaseSupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

type SupabaseClient = BaseSupabaseClient<Database>;

export interface PublicAvailabilityRow {
  laptopId: string;
  branchId: string | null;
  inStock: boolean;
}

export interface PublicAvailabilityResult {
  byLaptop: Map<string, boolean>;
  rows: PublicAvailabilityRow[];
  error: string | null;
}

/**
 * Reads only the public boolean availability RPC. Exact stock and active hold
 * counts remain server-side in Postgres and are never sent to public pages.
 */
export async function getPublicLaptopAvailability(
  supabase: SupabaseClient,
  laptopIds: string[]
): Promise<PublicAvailabilityResult> {
  const uniqueIds = Array.from(new Set(laptopIds));
  if (uniqueIds.length === 0) {
    return { byLaptop: new Map(), rows: [], error: null };
  }

  const { data, error } = await supabase.rpc(
    "get_public_laptop_availability",
    { p_laptop_ids: uniqueIds }
  );

  if (error) {
    return {
      byLaptop: new Map(),
      rows: [],
      error: "Unable to load laptop availability right now.",
    };
  }

  const rows = (data ?? []).map((row) => ({
    laptopId: row.laptop_id,
    branchId: row.branch_id,
    inStock: row.is_available,
  }));
  const byLaptop = new Map<string, boolean>();

  for (const row of rows) {
    byLaptop.set(
      row.laptopId,
      (byLaptop.get(row.laptopId) ?? false) || row.inStock
    );
  }

  for (const id of uniqueIds) {
    if (!byLaptop.has(id)) byLaptop.set(id, false);
  }

  return { byLaptop, rows, error: null };
}
