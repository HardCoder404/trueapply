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
      <div className={cn("mt-5 flex-1", centered && "flex flex-col justify-center")}>
        {children}
      </div>
      {note && (
        <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{note}</p>
      )}
    </section>
  );
}

export function ChartEmpty({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-40 place-items-center rounded-2xl border border-dashed border-border px-5 py-8 text-center text-sm leading-relaxed text-muted-foreground">
      <div>{children}</div>
    </div>
  );
}
