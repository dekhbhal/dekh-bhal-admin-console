import { describe, expect, it } from "vitest";
import type { components } from "@/lib/api/schema";
import { commissionShortfalls, type OfferDraft } from "./commission";

type Category = components["schemas"]["CategoryResponse"];

const price = (amount: string, commissionPercent: string) => ({
  id: "p", amount, currency: "INR", unit: "VISIT", commissionPercent, effectiveFrom: "2026-01-01T00:00:00Z", createdBy: "s", createdAt: "2026-01-01T00:00:00Z",
});
const categories = [
  {
    id: 1, code: "ELDER", name: "Elder", requiresLicense: false, active: true,
    subCategories: [
      { id: 11, categoryId: 1, code: "A", name: "Companionship", active: true, currentPrice: price("500.00", "15") },
      { id: 12, categoryId: 1, code: "B", name: "Personal Care", active: true, currentPrice: price("700.00", "15") },
      { id: 13, categoryId: 1, code: "C", name: "No price", active: false, currentPrice: null },
    ],
  },
] as Category[];

const draft = (over: Partial<OfferDraft>): OfferDraft => ({
  discountType: "PERCENT", discountValue: 10, maxDiscountAmount: null, categoryId: null, subServiceId: null, ...over,
});

describe("commissionShortfalls", () => {
  it("is quiet when the discount is within commission", () => {
    expect(commissionShortfalls(draft({ discountValue: 15 }), categories)).toEqual([]);
  });

  it("flags a percent discount above the commission rate", () => {
    expect(commissionShortfalls(draft({ discountValue: 20 }), categories).map((hit) => hit.name)).toEqual(["Companionship", "Personal Care"]);
  });

  it("respects the maximum discount cap", () => {
    expect(commissionShortfalls(draft({ discountValue: 20, maxDiscountAmount: 50 }), categories)).toEqual([]);
  });

  it("compares a flat discount per sub-category", () => {
    const hits = commissionShortfalls(draft({ discountType: "FLAT", discountValue: 80 }), categories);
    expect(hits).toEqual([{ name: "Companionship", discount: 80, commission: 75 }]);
    expect(commissionShortfalls(draft({ discountType: "FLAT", discountValue: 80, subServiceId: 12 }), categories)).toEqual([]);
  });
});
