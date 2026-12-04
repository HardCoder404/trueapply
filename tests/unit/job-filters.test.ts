import { describe, expect, it } from "vitest";

import { jobFiltersSchema } from "@/features/jobs/schemas";

describe("job board filters", () => {
  it("reads every filter from the address", () => {
    const parsed = jobFiltersSchema.parse({
      q: "React",
      min: "20",
      remote: "1",
      score: "likely",
      posted: "7",
      size: "11-50",
      verified: "1",
      sort: "salary",
    });
    expect(parsed).toEqual({
      q: "React",
      min: 20,
      remote: "1",
      score: "likely",
      posted: "7",
      size: "11-50",
      verified: "1",
      sort: "salary",
    });
  });

  it("drops only the value it cannot read and keeps the rest", () => {
    const parsed = jobFiltersSchema.parse({
      q: "Data",
      min: "20",
      score: "bogus",
      posted: "365",
      size: "huge",
      sort: "random",
    });
    expect(parsed).toEqual({ q: "Data", min: 20 });
  });
});
