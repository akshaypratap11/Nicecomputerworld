/**
 * Re-export shared domain and generated Supabase database types.
 */

export * from "./database";

export type LaptopAvailability =
  | "in_store"
  | "low_stock"
  | "on_hold"
  | "out_of_stock"
  | "coming_soon";

export type EnquiryKind = "enquiry" | "hold_request" | "visit_booking";

export interface LaptopSummary {
  id: string;
  slug: string;
  brand: string;
  model: string;
  series?: string;
  processor: string;
  ram: string;
  storage: string;
  display: string;
  availability: LaptopAvailability;
  imageUrl?: string | null;
}

export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}
