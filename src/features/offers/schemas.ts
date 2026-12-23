import { z } from "zod";

const isoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)), "Pick a valid date and time");
const limit = z.number().int().positive("Limits must be whole numbers above zero").nullable();

/** OfferCreateRequest, validated at the Server Action boundary. Amounts are rupees, as in the contract. */
export const offerSchema = z
  .object({
    code: z
      .string()
      .trim()
      .max(40)
      .regex(/^[A-Za-z0-9_-]*$/, "Code may use letters, digits, - and _ only")
      .transform((value) => (value ? value.toUpperCase() : undefined))
      .optional(),
    name: z.string().trim().min(1, "Name is required").max(120),
    discountType: z.enum(["PERCENT", "FLAT"]),
    discountValue: z.number({ error: "Enter a discount value" }).positive("Discount must be above zero"),
    maxDiscountAmount: z.number().positive("Maximum discount must be above zero").nullable(),
    minOrderAmount: z.number({ error: "Enter a minimum order (0 for none)" }).min(0),
    categoryId: z.number().int().nullable(),
    subServiceId: z.number().int().nullable(),
    audience: z.enum(["ALL", "NEW_USER"]),
    validFrom: isoDate,
    validTo: isoDate,
    totalLimit: limit,
    perUserLimit: limit,
  })
  .refine((offer) => offer.discountType !== "PERCENT" || offer.discountValue <= 100, {
    message: "A percent discount cannot exceed 100",
    path: ["discountValue"],
  })
  .refine((offer) => Date.parse(offer.validTo) > Date.parse(offer.validFrom), {
    message: "Valid to must be after valid from",
    path: ["validTo"],
  });

export type OfferInput = z.input<typeof offerSchema>;
