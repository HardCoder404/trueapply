import type { applicationEvents } from "@/db/schema";
import type { ApplicationStage } from "@/lib/constants";
import { cn } from "@/lib/utils";

import { stageLabels } from "./stage-badge";

type Event = Pick<typeof applicationEvents.$inferSelect, "toStage">;

const steps = ["applied", "reviewed", "shortlisted", "interview", "offered"] as const;

// How far the application got. A rejection keeps the steps it reached and
// marks the next one as where it stopped.
export function stageReach(stage: ApplicationStage, events: Event[]) {
  if (stage !== "rejected") return { reached: steps.indexOf(stage), stopped: false };
  const before = events
    .map((event) => steps.indexOf(event.toStage as (typeof steps)[number]))
    .filter((index) => index >= 0);
  return { reached: before.length ? Math.max(...before) : 0, stopped: true };
}

export function StageProgress({
  stage,
  events,
  className,
}: {
  stage: ApplicationStage;
  events: Event[];
  className?: string;
}) {
  const { reached, stopped } = stageReach(stage, events);
  const label = stopped ? "Not selected" : stageLabels[stage];

  return (
    <div className={cn("min-w-0", className)}>
      <p
        className={cn(
          "text-sm font-semibold",
          stopped
            ? "text-muted-foreground"
            : stage === "offered" && "text-success-foreground",
        )}
      >
        {label}
      </p>
      <ol
        className="mt-2 grid grid-cols-5 gap-1"
        aria-label={`${label}: step ${reached + 1} of ${steps.length}`}
      >
        {steps.map((step, index) => (
          <li
            key={step}
            title={stageLabels[step]}
            className={cn(
              "h-1.5 rounded-full",
              index <= reached
                ? stopped
                  ? "bg-muted-foreground/40"
                  : "bg-brand"
                : stopped && index === reached + 1
                  ? "bg-destructive/60"
                  : "bg-muted",
            )}
          />
        ))}
      </ol>
    </div>
  );
}
