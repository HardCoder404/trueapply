import type { ReactNode } from "react";

import { Eyebrow } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";

// One chart with its heading, an optional link out and a line saying how to
// read it.
export function ChartPanel({
  id,
  title,
  action,
  note,
  centered = false,
  className,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  note?: ReactNode;
  // Sits the figure in the middle when a neighbour makes the panel taller.
  // Without it a figure that can grow (flex-1) takes the extra height.
  centered?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "flex min-w-0 flex-col rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Eyebrow as="h2" id={id}>
          {title}
        </Eyebrow>
        {action}
      </div>
      <div className={cn("mt-5 flex flex-1 flex-col", centered && "justify-center")}>
        {children}
      </div>
      {note && (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{note}</p>
      )}
    </section>
  );
}

// What a panel shows before it has anything to chart, with an optional way
// forward underneath.
export function ChartEmpty({
  action,
  children,
}: {
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-40 flex-1 place-items-center rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm leading-relaxed text-muted-foreground">
      <div>
        <p className="mx-auto max-w-md text-pretty">{children}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
