import type { applicationEvents } from "@/db/schema";
import { formatDate } from "@/lib/format";

import { stageLabels } from "./stage-badge";

type Event = typeof applicationEvents.$inferSelect;

export function Timeline({ events }: { events: Event[] }) {
  const last = events.length - 1;

  return (
    <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[5px] before:w-px before:bg-border">
      {events.map((event, index) => (
        <li key={event.id} className="relative flex gap-4">
          <span
            aria-hidden
            className={`mt-1 size-[11px] shrink-0 rounded-full ring-4 ring-card ${index === last ? "bg-brand" : "bg-muted-foreground/40"}`}
          />
          <div className="min-w-0">
            <p className="text-sm">
              <span className="font-semibold">{stageLabels[event.toStage]}</span>
              <span className="text-muted-foreground">
                {" "}
                · {formatDate(event.createdAt)}
              </span>
            </p>
            {event.reason && (
              <p className="mt-1.5 inline-block rounded-2xl rounded-tl-md bg-secondary px-3.5 py-2 text-sm text-muted-foreground">
                &ldquo;{event.reason}&rdquo;
              </p>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
