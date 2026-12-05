import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const listJobChallenges = vi.fn();
const generateChallenges = vi.fn();
const values = vi.fn();

vi.mock("@/features/challenges/queries", () => ({ listJobChallenges }));
vi.mock("@/features/challenges/generator", () => ({ generateChallenges }));
vi.mock("@/db", () => ({ getDb: () => ({ insert: () => ({ values }) }) }));

const { GroqUnavailableError } = await import("@/lib/ai/groq");
const { ensureChallenges } = await import("@/features/challenges/ensure");

const job = {
  id: "job-1",
  title: "Backend",
  description: "Payments",
  skills: ["Node.js"],
};

describe("ensureChallenges", () => {
  beforeEach(() => vi.clearAllMocks());

  it("leaves a role that already has challenges alone", async () => {
    listJobChallenges.mockResolvedValue([{ id: "c1" }]);
    expect(await ensureChallenges(job)).toBe(true);
    expect(generateChallenges).not.toHaveBeenCalled();
  });

  it("writes challenges for a role without any", async () => {
    listJobChallenges.mockResolvedValue([]);
    generateChallenges.mockResolvedValue([{ title: "Idempotent refunds" }]);
    expect(await ensureChallenges(job)).toBe(true);
    expect(values).toHaveBeenCalledWith([
      { title: "Idempotent refunds", jobId: "job-1" },
    ]);
  });

  it("reports false when the writer is down, so the role stays closed", async () => {
    listJobChallenges.mockResolvedValue([]);
    generateChallenges.mockRejectedValue(new GroqUnavailableError("down"));
    expect(await ensureChallenges(job)).toBe(false);
    expect(values).not.toHaveBeenCalled();
  });

  it("lets a real bug surface", async () => {
    listJobChallenges.mockResolvedValue([]);
    generateChallenges.mockRejectedValue(new TypeError("bug"));
    await expect(ensureChallenges(job)).rejects.toThrow("bug");
  });
});
