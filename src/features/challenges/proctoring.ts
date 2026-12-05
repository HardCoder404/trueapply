import type { Proctoring } from "@/db/schema";

// The third time a candidate leaves a proctored attempt ends it.
export const proctorStrikeLimit = 3;

// AI-allowed tasks expect other tools and windows, so only the others are
// proctored.
export const proctored = (challenge: { mode: string }) => challenge.mode !== "ai_allowed";

const leaveLabels: Record<Proctoring["events"][number]["kind"], string> = {
  tab: "Switched tab",
  window: "Switched window",
  fullscreen: "Left full screen",
  exit: "Pressed Exit",
};

export const leaveLabel = (kind: Proctoring["events"][number]["kind"]) =>
  leaveLabels[kind];
