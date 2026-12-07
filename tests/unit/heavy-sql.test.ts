import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { heavySql } = await import("@/features/challenges/sql-examples");

describe("heavySql", () => {
  it("lets ordinary example SQL through", () => {
    expect(heavySql("create table t (id int); insert into t values (1), (2);")).toBe(
      false,
    );
    expect(heavySql("select * from generate_series(1, 12)")).toBe(false);
  });

  it("stops SQL that can stall the server", () => {
    expect(heavySql("select pg_sleep(30)")).toBe(true);
    expect(
      heavySql(
        "WITH RECURSIVE r AS (select 1 union all select 1 from r) select * from r",
      ),
    ).toBe(true);
    expect(heavySql("select count(*) from generate_series(1, 50000000)")).toBe(true);
    expect(heavySql("select repeat('x', 100000000)")).toBe(true);
  });
});
