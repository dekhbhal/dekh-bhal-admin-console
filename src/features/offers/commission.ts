import type { components } from "@/lib/api/schema";

type Category = components["schemas"]["CategoryResponse"];

export type OfferDraft = {
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  maxDiscountAmount: number | null;
  categoryId: number | null;
  subServiceId: number | null;
};

/**
 * Sub-categories (with a current price) where the discount would exceed the platform commission,
 * meaning the platform loses money on that booking. Amounts are rupees, as in the catalog.
 */
export function commissionShortfalls(draft: OfferDraft, categories: Category[]) {
  if (!(draft.discountValue > 0)) return [];
  const subs = categories
    .filter((category) => draft.categoryId == null || category.id === draft.categoryId)
    .flatMap((category) => category.subCategories ?? [])
    .filter((sub) => draft.subServiceId == null || sub.id === draft.subServiceId);
  const hits: { name: string; discount: number; commission: number }[] = [];
  for (const sub of subs) {
    const price = Number(sub.currentPrice?.amount);
    const commissionPercent = Number(sub.currentPrice?.commissionPercent);
    if (!(price > 0) || Number.isNaN(commissionPercent)) continue;
    const raw = draft.discountType === "PERCENT" ? (price * draft.discountValue) / 100 : draft.discountValue;
    const discount = Math.min(raw, draft.maxDiscountAmount ?? Infinity, price);
    const commission = (price * commissionPercent) / 100;
    if (discount > commission) hits.push({ name: sub.name, discount, commission });
  }
  return hits;
}
