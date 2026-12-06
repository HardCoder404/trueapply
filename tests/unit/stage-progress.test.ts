import { describe, expect, it } from "vitest";

import { stageReach } from "@/features/applications/components/stage-progress";

const events = (...stages: string[]) => stages.map((toStage) => ({ toStage })) as never;

describe("stageReach", () => {
  it("counts the steps up to the current stage", () => {
    expect(stageReach("applied", events("applied"))).toEqual({
      reached: 0,
      stopped: false,
    });
    expect(stageReach("interview", events("applied", "interview"))).toEqual({
      reached: 3,
      stopped: false,
    });
  });

  it("keeps the furthest step a rejection reached", () => {
    expect(
      stageReach("rejected", events("applied", "reviewed", "shortlisted", "rejected")),
    ).toEqual({ reached: 2, stopped: true });
    expect(stageReach("rejected", events("rejected"))).toEqual({
      reached: 0,
      stopped: true,
    });
  });
});
