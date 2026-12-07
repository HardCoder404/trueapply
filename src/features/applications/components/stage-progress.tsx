import { Check, X } from "lucide-react";

import type { applicationEvents } from "@/db/schema";
import type { ApplicationStage } from "@/lib/constants";
import { cn } from "@/lib/utils";

import { stageLabels } from "./stage-badge";

type Event = Pick<typeof applicationEvents.$inferSelect, "toStage">;

const steps = [
  "applied",
  "reviewed",
  "shortlisted",
  "interview",
  "offered",
  "hired",
] as const;

// How far the application got. A rejection keeps the steps it reached and
// marks the next one as where it stopped.
export function stageReach(stage: ApplicationStage, events: Event[]) {
  if (stage !== "rejected") return { reached: steps.indexOf(stage), stopped: false };
  const before = events
    .map((event) => steps.indexOf(event.toStage as (typeof steps)[number]))
    .filter((index) => index >= 0);
  return { reached: before.length ? Math.max(...before) : 0, stopped: true };
}

const short: Record<(typeof steps)[number], string> = {
  applied: "Applied",
  reviewed: "Reviewed",
  shortlisted: "Shortlist",
  interview: "Interview",
  offered: "Offer",
  hired: "Hired",
};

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
  // Green is kept for the one outcome worth celebrating.
  const won = stage === "offered" || stage === "hired";

  return (
    <ol
      className={cn("grid min-w-0 grid-cols-6", className)}
      aria-label={`${label}: step ${reached + 1} of ${steps.length}`}
    >
      {steps.map((step, index) => {
        const done =
          index < reached || (index === reached && (stopped || step === "hired"));
        const current = index === reached && !stopped && step !== "hired";
        const halted = stopped && index === reached + 1;
        const lit = index <= reached;
        return (
          <li
            key={step}
            aria-current={current ? "step" : undefined}
            className={cn(
              "relative flex flex-col items-center gap-1.5 text-center",
              // The line from the previous step into this one.
              index > 0 &&
                "before:absolute before:top-[9px] before:right-1/2 before:h-0.5 before:w-full",
              index > 0 &&
                (lit && !stopped
                  ? won
                    ? "before:bg-success-foreground"
                    : "before:bg-brand"
                  : lit
                    ? "before:bg-muted-foreground/40"
                    : "before:bg-border"),
            )}
          >
            <span
              aria-hidden
              className={cn(
                "relative z-10 grid size-5 place-items-center rounded-full text-[10px] font-bold",
                done &&
                  !stopped &&
                  (won ? "bg-success-foreground text-white" : "bg-brand text-white"),
                done && stopped && "bg-muted-foreground/50 text-white",
                current && "bg-card ring-2 ring-primary",
                halted && "bg-destructive text-white",
                !done && !current && !halted && "border-2 border-border bg-card",
              )}
            >
              {done ? (
                <Check className="size-3" strokeWidth={3} />
              ) : halted ? (
                <X className="size-3" strokeWidth={3} />
              ) : current ? (
                <span className="size-2 animate-pulse rounded-full bg-primary" />
              ) : null}
            </span>
            <span
              className={cn(
                "text-[11px] leading-none whitespace-nowrap",
                // Narrow phones, and the tight table column on small laptops, keep only
                // the label that matters.
                !current && !halted && "max-[359px]:invisible lg:max-xl:invisible",
                current || halted ? "font-semibold" : "font-medium",
                halted
                  ? "text-destructive"
                  : current
                    ? "text-foreground"
                    : done && !stopped
                      ? "text-foreground/70"
                      : "text-muted-foreground/70",
              )}
            >
              {halted ? "Rejected" : short[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
