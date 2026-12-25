import { z } from "zod";

export const USE_TAGS = ["student", "office", "gaming", "editing"] as const;
export type UseTag = (typeof USE_TAGS)[number];

export const MAX_PHOTOS_PER_LAPTOP = 8;
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const LOW_STOCK_THRESHOLD = 2;
export const ADMIN_PAGE_SIZE = 12;

/**
 * Generates a URL-safe slug from brand and model.
 */
export function generateLaptopSlug(brand: string, model: string): string {
  const raw = `${brand} ${model}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 110);

  return raw || "laptop";
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .optional()
    .default("")
    .transform((v) => (v ? v : null));

const optionalInt = (label: string, min: number, max: number) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined) return null;
      const str = String(v).trim();
      if (!str) return null;
      const num = Number(str);
      return Number.isFinite(num) ? num : Number.NaN;
    })
    .refine(
      (n) => n === null || (Number.isInteger(n) && n >= min && n <= max),
      { message: `${label} must be a whole number between ${min} and ${max}.` }
    );

const optionalDecimal = (label: string, min: number, max: number) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === null || v === undefined) return null;
      const str = String(v).trim();
      if (!str) return null;
      const num = Number(str);
      return Number.isFinite(num) ? num : Number.NaN;
    })
    .refine((n) => n === null || (n >= min && n <= max), {
      message: `${label} must be between ${min} and ${max}.`,
    });

export const laptopFormSchema = z.object({
  brand: z
    .string()
    .trim()
    .min(1, "Brand is required.")
    .max(80, "Brand is too long."),
  model: z
    .string()
    .trim()
    .min(1, "Model is required.")
    .max(140, "Model is too long."),
  processor: optionalText(140),
  generation: optionalText(80),
  ram_gb: optionalInt("RAM (GB)", 1, 1024),
  storage_gb: optionalInt("Storage (GB)", 16, 16384),
  storage_type: optionalText(60),
  screen_inch: optionalDecimal("Screen size (inch)", 8, 25),
  graphics: optionalText(140),
  os: optionalText(80),
  battery: optionalText(80),
  weight_kg: optionalDecimal("Weight (kg)", 0.3, 10),
  color: optionalText(60),
  warranty: optionalText(140),
  description: optionalText(4000),
  use_tags: z
    .array(z.string())
    .optional()
    .default([])
    .transform((tags) =>
      Array.from(
        new Set(
          tags
            .map((t) => t.trim().toLowerCase())
            .filter((t): t is UseTag =>
              (USE_TAGS as readonly string[]).includes(t)
            )
        )
      )
    ),
  is_coming_soon: z
    .union([z.boolean(), z.literal("on"), z.literal("true"), z.null(), z.undefined()])
    .transform((v) => v === true || v === "on" || v === "true"),
});

export type LaptopFormInput = z.infer<typeof laptopFormSchema>;

export const stockQuantitySchema = z.object({
  laptopId: z.string().uuid("Invalid laptop ID."),
  branchId: z.string().uuid("Select a valid branch."),
  quantity: z
    .union([z.string(), z.number()])
    .transform((v) => Number(String(v).trim()))
    .refine((n) => Number.isInteger(n) && n >= 0 && n <= 10000, {
      message: "Quantity must be a whole number (0 or more).",
    }),
});

export const addUnitSchema = z.object({
  laptopId: z.string().uuid("Invalid laptop ID."),
  branchId: z.string().uuid("Select a valid branch."),
  serialNo: z
    .string()
    .trim()
    .min(2, "Enter a serial number.")
    .max(100, "Serial number is too long."),
  warrantyUntil: z
    .union([
      z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid date."),
      z.literal(""),
      z.null(),
      z.undefined(),
    ])
    .transform((v) => (v ? v : null)),
});

export const adminListParamsSchema = z.object({
  q: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw ? raw.trim().slice(0, 80) : "";
    }),
  brand: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw ? raw.trim().slice(0, 80) : "";
    }),
  lowStock: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      return raw === "1" || raw === "true";
    }),
  page: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((v) => {
      const raw = Array.isArray(v) ? v[0] : v;
      const num = raw ? Number.parseInt(raw, 10) : 1;
      return Number.isFinite(num) && num >= 1 && num <= 500 ? num : 1;
    }),
});

export type AdminListParams = z.infer<typeof adminListParamsSchema>;
