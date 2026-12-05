"use client";

import { Clock } from "lucide-react";
import { useSyncExternalStore } from "react";

import { cn } from "@/lib/utils";

// The last two minutes are shown in red.
const warnBelow = 120;

function subscribe(onChange: () => void) {
  const id = setInterval(onChange, 1000);
  return () => clearInterval(id);
}

function useSecondsLeft(endsAt: string) {
  const end = new Date(endsAt).getTime();
  return useSyncExternalStore(
    subscribe,
    () => Math.max(0, Math.floor((end - Date.now()) / 1000)),
    () => null,
  );
}

const clock = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export function ChallengeTimer({ endsAt }: { endsAt: string }) {
  const seconds = useSecondsLeft(endsAt);
  if (seconds === null) return <span className="tabular-nums">--:--</span>;

  return (
    <span
      role="timer"
      aria-live="off"
      className={cn(
        "tabular-nums",
        seconds === 0 && "line-through opacity-60",
        seconds > 0 && seconds < warnBelow && "animate-pulse text-red-500",
      )}
    >
      {clock(seconds)}
    </span>
  );
}

// The clock as a pill that sits over the gap between the task and the
// editor, at the bottom where the eye lands while typing.
export function TimerPill({ endsAt, className }: { endsAt: string; className?: string }) {
  const seconds = useSecondsLeft(endsAt);
  const urgent = seconds !== null && seconds > 0 && seconds < warnBelow;

  return (
    <div
      className={cn(
        "flex h-11 items-center gap-2.5 rounded-full border bg-card pr-4 pl-3 shadow-[0_10px_30px_-10px_rgb(16_24_40/0.35)] transition-colors",
        urgent
          ? "border-red-300 bg-red-50 text-red-600"
          : "border-border text-foreground",
        className,
      )}
      title="Time left. The clock keeps running if you leave the page; at 0:00 your code is submitted."
    >
      <span className="relative grid size-6 place-items-center">
        {urgent && (
          <span className="absolute inset-0 animate-ping rounded-full bg-red-400/40" />
        )}
        <Clock
          className={cn("relative size-4", urgent ? "text-red-600" : "text-primary")}
          aria-hidden
        />
      </span>
      <span className="leading-none">
        <span
          className={cn(
            "block text-[10px] font-semibold tracking-wide uppercase",
            urgent ? "text-red-500" : "text-muted-foreground",
          )}
        >
          {urgent ? "Hurry up" : "Time left"}
        </span>
        <span
          role="timer"
          aria-live="off"
          className={cn(
            "mt-1 block font-mono text-[17px] font-semibold tabular-nums",
            seconds === 0 && "line-through opacity-60",
          )}
        >
          {seconds === null ? "--:--" : clock(seconds)}
        </span>
      </span>
    </div>
  );
}
