import { describe, expect, it } from "vitest";

import { motionBetween } from "@/features/challenges/proctor/camera";
import {
  leaveLabel,
  proctorStrikeLimit,
  proctored,
} from "@/features/challenges/proctoring";

const frame = (value: number) => new Uint8ClampedArray(32 * 24).fill(value);

describe("motionBetween", () => {
  it("treats the first frame as all new", () => {
    expect(motionBetween(null, frame(10))).toBe(100);
  });

  it("ignores small light changes", () => {
    expect(motionBetween(frame(100), frame(110))).toBe(0);
  });

  it("measures the share of the picture that changed", () => {
    const next = frame(100);
    next.fill(200, 0, next.length / 4);
    expect(motionBetween(frame(100), next)).toBe(25);
  });
});

describe("proctoring rules", () => {
  it("proctors every task except AI-allowed ones", () => {
    expect(proctored({ mode: "standard" })).toBe(true);
    expect(proctored({ mode: "ai_allowed" })).toBe(false);
  });

  it("ends the test at the third leave and names each kind", () => {
    expect(proctorStrikeLimit).toBe(3);
    expect(leaveLabel("fullscreen")).toBe("Left full screen");
    expect(leaveLabel("exit")).toBe("Pressed Exit");
  });
});
