import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const currentUser = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({ currentUser: () => currentUser() }));

const { ClerkAPIResponseError } = await import("@clerk/nextjs/errors");
const { clerkUserOrNull } = await import("@/features/auth/clerk-user");

describe("clerkUserOrNull", () => {
  beforeEach(() => {
    currentUser.mockReset();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  it("returns the Clerk user", async () => {
    currentUser.mockResolvedValue({ id: "user_1" });
    expect(await clerkUserOrNull()).toEqual({ id: "user_1" });
  });

  it("falls back to null when Clerk can't be reached", async () => {
    currentUser.mockRejectedValue(
      new ClerkAPIResponseError("fetch failed", {
        data: [{ code: "unexpected_error", message: "fetch failed" }],
        status: 0,
      }),
    );
    expect(await clerkUserOrNull()).toBeNull();
  });

  it("does not hide other errors", async () => {
    currentUser.mockRejectedValue(new Error("boom"));
    await expect(clerkUserOrNull()).rejects.toThrow("boom");
  });
});
