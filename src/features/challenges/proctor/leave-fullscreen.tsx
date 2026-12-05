"use client";

import { useEffect } from "react";

// The test is over once the result shows: give the window back.
export function LeaveFullscreen() {
  useEffect(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }, []);
  return null;
}
