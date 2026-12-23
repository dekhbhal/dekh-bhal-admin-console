import { describe, expect, it } from "vitest";
import { formatPaise, rupeesToPaise } from "./format";

describe("money formatting", () => {
  it("parses rupees to exact paise", () => {
    expect(rupeesToPaise("120")).toBe(12000);
    expect(rupeesToPaise("120.5")).toBe(12050);
    expect(rupeesToPaise(" 0.29 ")).toBe(29);
    expect(rupeesToPaise("1.005")).toBeNull();
    expect(rupeesToPaise("0")).toBeNull();
    expect(rupeesToPaise("-5")).toBeNull();
    expect(rupeesToPaise("1e3")).toBeNull();
  });

  it("formats paise as rupees", () => {
    expect(formatPaise(12050)).toBe("₹120.50");
    expect(formatPaise(null)).toBe("—");
  });
});
