import type { ReactNode } from "react";

import { Bone, Line } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// A ChartPanel while it loads: the same card, its label pill, an optional
// link on the right, and whatever outline the chart itself needs.
export function PanelSkeleton({
  label = "w-32",
  action,
  note,
  className,
  children,
}: {
  // Width of the label pill.
  label?: string;
  // Width of the link or badge on the right, if the panel has one.
  action?: string;
  note?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <Bone className={cn("h-7", label)} />
        {action && <Line className={action} />}
      </div>
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
      {note && <Line size="xs" box="mt-4" className="w-2/3" />}
    </div>
  );
}

// StatTiles while they load: two across on a phone, four on a desktop.
export function StatTilesSkeleton({ count = 4 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
      {Array.from({ length: count }, (_, tile) => (
        <li
          key={tile}
          className="@container min-w-0 rounded-3xl border border-border bg-card p-4 shadow-soft sm:p-5"
        >
          <div className="flex h-full flex-col gap-3 @[14rem]:flex-row @[14rem]:gap-4">
            <Bone className="size-12 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <Line className="w-24" />
              <Line size="3xl" box="mt-0.5" className="w-12" />
              <Line box="mt-0.5" className="w-4/5" />
              <Line className="w-1/2" />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
