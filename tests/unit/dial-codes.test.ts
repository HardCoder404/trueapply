import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { dialCodes } = await import("@/features/settings/dial-codes");

describe("dial codes", () => {
  const codes = dialCodes();

  it("lists every country once, by name", () => {
    expect(codes.length).toBeGreaterThan(200);
    expect(new Set(codes.map((code) => code.iso)).size).toBe(codes.length);
    const names = codes.map((code) => code.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
  });

  it("uses the standard region names", () => {
    expect(codes).toContainEqual({ iso: "IN", name: "India", dial: "+91" });
    expect(codes.find((code) => code.iso === "AS")?.name).toBe("American Samoa");
  });
});
