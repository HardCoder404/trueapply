import { describe, expect, it } from "vitest";

import { checkCover, coverMaxBytes, coverUrl } from "@/features/settings/cover";

const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);

describe("checkCover", () => {
  it("takes a real JPEG, PNG or WebP", () => {
    expect(checkCover("image/jpeg", jpeg)).toBeNull();
    expect(checkCover("image/png", png)).toBeNull();
    expect(checkCover("image/webp", webp)).toBeNull();
  });

  it("refuses other types, whatever the bytes are", () => {
    expect(checkCover("image/svg+xml", jpeg)).toMatch(/JPEG, PNG or WebP/);
    expect(checkCover("text/html", png)).toMatch(/JPEG, PNG or WebP/);
  });

  it("refuses a file whose bytes do not match the type it claims", () => {
    expect(checkCover("image/jpeg", png)).toMatch(/not an image/);
    expect(checkCover("image/png", new Uint8Array([0x3c, 0x73, 0x63, 0x72]))).toMatch(
      /not an image/,
    );
  });

  it("refuses anything over the size limit", () => {
    const big = new Uint8Array(coverMaxBytes + 1);
    big.set(jpeg);
    expect(checkCover("image/jpeg", big)).toMatch(/too large/);
  });
});

describe("coverUrl", () => {
  it("is null without a cover and carries the upload time with one", () => {
    expect(coverUrl("u1", null)).toBeNull();
    expect(coverUrl("u1", undefined)).toBeNull();
    expect(coverUrl("u1", new Date(1_700_000_000_000))).toBe(
      "/api/cover/u1/1700000000000",
    );
  });
});
