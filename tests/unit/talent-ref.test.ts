import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { readTalentRef, talentRef } = await import("@/features/talent/ref");

const company = "7b0c2f5e-1d1a-4c8e-9a51-0f2a6f0b9c11";
const other = "c3f1d2a4-5b6c-4d7e-8f90-a1b2c3d4e5f6";
const user = "0e9d8c7b-6a5f-4e3d-2c1b-a09f8e7d6c5b";

describe("talentRef", () => {
  it("hides the user id and reads back for the same company", () => {
    const ref = talentRef(company, user);
    expect(ref).not.toContain(user.replace(/-/g, ""));
    expect(talentRef(company, user)).toBe(ref);
    expect(readTalentRef(company, ref)).toBe(user);
  });

  it("is useless to another company and to tampering", () => {
    const ref = talentRef(company, user);
    expect(talentRef(other, user)).not.toBe(ref);
    expect(readTalentRef(other, ref)).toBeNull();
    expect(readTalentRef(company, `${ref.slice(0, -2)}AA`)).toBeNull();
    expect(readTalentRef(company, user)).toBeNull();
  });
});
