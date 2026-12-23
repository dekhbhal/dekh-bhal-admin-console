import { z } from "zod";

export const priceSchema = z.object({
  amount: z
    .string()
    .trim()
    .regex(/^[0-9]+(\.[0-9]+)?$/, "Enter an amount like 500.00")
    .refine((value) => Number(value) > 0, "Amount must be above zero"),
  currency: z.string().trim().length(3, "Use a 3-letter currency code, e.g. INR"),
  unit: z.enum(["HOUR", "VISIT", "SHIFT"]),
  commissionPercent: z
    .string()
    .trim()
    .refine((value) => {
      const num = Number(value);
      return value !== "" && !Number.isNaN(num) && num >= 0 && num <= 100;
    }, "Commission must be between 0 and 100"),
  effectiveFrom: z.string().min(1, "Pick an effective date"),
});

export const categorySchema = z.object({
  code: z.string().trim().min(1, "Code is required").max(40),
  name: z.string().trim().min(1, "Name is required").max(80),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(80).optional(),
  requiresLicense: z.boolean(),
  displayOrder: z.coerce.number().int().nullable().optional(),
});

export const subCategorySchema = z.object({
  code: z.string().trim().min(1, "Code is required").max(40),
  name: z.string().trim().min(1, "Name is required").max(100),
  description: z.string().trim().max(500).optional(),
  durationMinutes: z.coerce.number().int().positive("Duration must be positive").nullable().optional(),
  active: z.boolean(),
});
