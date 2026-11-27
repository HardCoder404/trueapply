import { describe, expect, it } from "vitest";

import { keepNumber } from "@/lib/number-text";

describe("keepNumber", () => {
  it("keeps only digits in a whole-number field", () => {
    expect(keepNumber("8a5", "digits")).toBe("85");
    expect(keepNumber("1e2", "digits")).toBe("12");
    expect(keepNumber("-4.5", "digits")).toBe("45");
    expect(keepNumber("abc", "digits")).toBe("");
  });

  it("keeps one point and two places in a decimal field", () => {
    expect(keepNumber("8.5", "decimal")).toBe("8.5");
    expect(keepNumber("₹ 12.75 LPA", "decimal")).toBe("12.75");
    expect(keepNumber("8.5.3", "decimal")).toBe("8.53");
    expect(keepNumber("8.756", "decimal")).toBe("8.75");
    expect(keepNumber("12e3", "decimal")).toBe("123");
    expect(keepNumber("8.", "decimal")).toBe("8.");
    expect(keepNumber("9.99", "decimal", 1)).toBe("9.9");
  });

  it("keeps a phone number's digits and separators, + only first", () => {
    expect(keepNumber("+91 98765-43210", "phone")).toBe("+91 98765-43210");
    expect(keepNumber("(080) 4567 8900", "phone")).toBe("(080) 4567 8900");
    expect(keepNumber("+91 98x765 call me", "phone")).toBe("+91 98765  ");
    expect(keepNumber("91+98765", "phone")).toBe("9198765");
    expect(keepNumber("++91", "phone")).toBe("+91");
  });
});
