import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

// A stand-in for the usage log: inserts add a row, the count reads them back.
const rows: string[] = [];
const deleted: string[] = [];
vi.mock("@/db", () => ({
  getDb: () => ({
    insert: () => ({
      values: () => ({
        returning: async () => {
          const id = `row-${rows.length}`;
          rows.push(id);
          return [{ id }];
        },
      }),
    }),
    select: () => ({
      from: () => ({ where: async () => [{ total: rows.length }] }),
    }),
    delete: () => ({
      where: async () => {
        deleted.push(rows.pop()!);
      },
    }),
  }),
}));

const { dailyAllowance, takeAllowance } = await import("@/lib/usage");

describe("takeAllowance", () => {
  beforeEach(() => {
    rows.length = 0;
    deleted.length = 0;
  });

  it("allows up to the day's allowance, then refuses without keeping the extra row", async () => {
    for (let i = 0; i < dailyAllowance.ranking; i++) {
      expect(await takeAllowance("user", "ranking")).toBe(true);
    }
    expect(await takeAllowance("user", "ranking")).toBe(false);
    expect(rows).toHaveLength(dailyAllowance.ranking);
    expect(deleted).toHaveLength(1);
  });
});
