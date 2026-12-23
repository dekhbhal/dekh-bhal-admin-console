import { describe, expect, it } from "vitest";
import { dateRange, delta } from "./range";

const NOW = Date.parse("2026-12-18T15:00:00Z");

describe("dashboard date range", () => {
  it("defaults to the last 7 days with an exclusive API end", () => {
    expect(dateRange({}, NOW)).toEqual({
      from: "2026-12-12",
      to: "2026-12-18",
      fromIso: "2026-12-12T00:00:00.000Z",
      toIso: "2026-12-19T00:00:00.000Z",
      previousTo: "2026-12-11",
    });
  });

  it("swaps a reversed range and ignores malformed input", () => {
    expect(dateRange({ from: "2026-12-10", to: "2026-12-01" }, NOW)).toMatchObject({ from: "2026-12-01", to: "2026-12-10" });
    expect(dateRange({ from: "12/01/2026", to: "nope" }, NOW)).toMatchObject({ from: "2026-12-12", to: "2026-12-18" });
  });

  it("formats period-over-period change", () => {
    expect(delta(110, 100, "100")).toBe("+10.0% vs previous 100");
    expect(delta(90, 100, "100")).toBe("-10.0% vs previous 100");
    expect(delta(5, 0, "0")).toBe("Previous 0");
    expect(delta(null, 3, "3")).toBe("Previous 3");
  });
});
