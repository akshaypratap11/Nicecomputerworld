import { z } from "zod";

export const STORE_PRODUCT_CATEGORIES = [
  "desktop_pc",
  "led_tv",
  "monitor",
] as const;
export type StoreProductCategory = (typeof STORE_PRODUCT_CATEGORIES)[number];
export type ProductCategory = "laptop" | StoreProductCategory;

export const STORE_PRODUCT_CATEGORY_LABELS: Record<StoreProductCategory, string> = {
  desktop_pc: "Desktop computers",
  led_tv: "LED TVs",
  monitor: "LED monitors",
};

export const storeProductCategorySchema = z.enum(STORE_PRODUCT_CATEGORIES);
export const productExtraSpecsSchema = z
  .record(z.string().trim().min(1).max(60), z.string().trim().max(180))
  .default({});
