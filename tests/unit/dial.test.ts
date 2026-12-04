import { describe, expect, it } from "vitest";

import { flagOf, joinPhone, splitPhone } from "@/lib/dial";

const codes = [
  { iso: "CA", dial: "+1" },
  { iso: "IN", dial: "+91" },
  { iso: "JM", dial: "+1 876" },
  { iso: "GB", dial: "+44" },
  { iso: "US", dial: "+1" },
];
const india = codes[1];

describe("splitPhone", () => {
  it("reads the country and keeps the rest as typed", () => {
    expect(splitPhone("+91 98765 43210", codes, india)).toEqual({
      code: india,
      number: "98765 43210",
    });
  });

  it("prefers the longest code, and the usual country for a shared one", () => {
    expect(splitPhone("+1 876 555 0100", codes, india).code.iso).toBe("JM");
    expect(splitPhone("+1 415 555 0100", codes, india)).toEqual({
      code: codes[4],
      number: "415 555 0100",
    });
  });

  it("keeps the given country for a number saved without a code", () => {
    expect(splitPhone("98765 43210", codes, india)).toEqual({
      code: india,
      number: "98765 43210",
    });
    expect(splitPhone("+999 123", codes, india).number).toBe("+999 123");
  });
});

describe("joinPhone", () => {
  it("puts the code in front, and saves nothing for an empty number", () => {
    expect(joinPhone("+91", " 98765 43210 ")).toBe("+91 98765 43210");
    expect(joinPhone("+91", "  ")).toBe("");
    expect(joinPhone("+91", "+999 123 4567")).toBe("+999 123 4567");
  });
});

it("draws the flag from the country code", () => {
  expect(flagOf("IN")).toBe("🇮🇳");
});
