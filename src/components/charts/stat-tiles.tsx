import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { IconDisc, type DiscTone } from "@/components/layout/icon-disc";

export type TileStat = {
  icon: LucideIcon;
  tone: DiscTone;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
};

// The headline numbers as tiles, each led by an icon disc: two across on a
// phone, four on a desktop. A tile lays out sideways once it is wide enough.
export function StatTiles({ label, stats }: { label: string; stats: TileStat[] }) {
  return (
    <ul aria-label={label} className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
      {stats.map((stat) => (
        <li
          key={stat.label}
          className="@container min-w-0 rounded-3xl border border-border bg-card p-4 shadow-soft transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-lift sm:p-5"
        >
          <div className="flex h-full flex-col gap-3 @[14rem]:flex-row @[14rem]:gap-4">
            <IconDisc icon={stat.icon} tone={stat.tone} className="rounded-xl" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-muted-foreground">{stat.label}</p>
              <p className="mt-0.5 text-3xl font-bold tracking-tight tabular-nums">
                {stat.value}
              </p>
              {stat.hint && (
                <p className="mt-0.5 text-sm text-pretty text-muted-foreground">
                  {stat.hint}
                </p>
              )}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
