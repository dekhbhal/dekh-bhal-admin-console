import { describe, expect, it } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(toCsv(["a", "b"], [["x,y", 'say "hi"'], ["line1\nline2", null]])).toBe(
      'a,b\r\n"x,y","say ""hi"""\r\n"line1\nline2",\r\n',
    );
  });

  it("neutralises spreadsheet formulas", () => {
    expect(toCsv(["v"], [["=HYPERLINK(1)"], ["-5"], ["@cmd"], [42]])).toBe("v\r\n'=HYPERLINK(1)\r\n'-5\r\n'@cmd\r\n42\r\n");
  });
});
