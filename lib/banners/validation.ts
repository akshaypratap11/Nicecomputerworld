import { z } from "zod";

/**
 * Accepts ONLY internal relative paths starting with a single "/" (e.g. "/laptops?use=student")
 * or strict "https://" URLs. Blocks javascript:, data:, http:, and protocol-relative "//".
 */
export function isSafeBannerLink(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;

  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//") && !trimmed.includes("\\");
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const bannerCreateSchema = z.object({
  imagePath: z
    .string()
    .trim()
    .min(3, "Image path is required.")
    .max(300, "Image path is too long.")
    .refine(
      (p) => !p.includes("..") && !p.startsWith("/") && !p.startsWith("http"),
      "Invalid storage image path."
    ),
  title: z
    .string()
    .trim()
    .min(2, "Enter a short banner title.")
    .max(120, "Title is too long."),
  link: z
    .string()
    .trim()
    .max(400, "Link is too long.")
    .optional()
    .default("")
    .refine(
      isSafeBannerLink,
      "Link must be an internal path (starting with /) or an https:// URL."
    )
    .transform((v) => (v ? v : null)),
});

export const bannerUpdateSchema = z.object({
  id: z.string().uuid("Invalid banner ID."),
  title: z
    .string()
    .trim()
    .min(2, "Enter a short banner title.")
    .max(120, "Title is too long."),
  link: z
    .string()
    .trim()
    .max(400, "Link is too long.")
    .optional()
    .default("")
    .refine(
      isSafeBannerLink,
      "Link must be an internal path (starting with /) or an https:// URL."
    )
    .transform((v) => (v ? v : null)),
  isActive: z.boolean(),
});
