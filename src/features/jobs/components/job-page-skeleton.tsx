import type { ReactNode } from "react";

import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// The apply button and its note, while the page checks who is looking.
export function ActionsSkeleton() {
  return (
    <div aria-hidden className="flex flex-col lg:items-end">
      <Bone className="h-11 w-full lg:w-48" />
      <Line size="xs" box="mt-2" className="w-40" />
    </div>
  );
}

const panel =
  "rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]";

// A section of the role's main panel: its heading, then what it holds.
function SectionSkeleton({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="p-5 sm:p-7">
      <Line size="lg" className={title} />
      {children}
    </div>
  );
}

// The role page with its panels empty: breadcrumb, the header with its four
// facts, the long panel of sections and the Reality Score breakdown beside it.
export function JobSkeleton() {
  return (
    <Loading className="space-y-6">
      <Line className="w-72" />

      <div className={cn(panel, "p-5 sm:p-7")}>
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row">
            <Bone className="size-12 shrink-0 rounded-xl sm:size-14" />
            <div className="min-w-0">
              <Line size="2xl" box="sm:h-[2.1875rem]" className="w-72" />
              <Line box="mt-1.5" className="w-80 max-w-full" />
              <div className="mt-4 flex flex-wrap gap-2">
                <Bone className="h-7 w-28" />
                <Bone className="h-7 w-20" />
                <Bone className="h-7 w-44" />
              </div>
            </div>
          </div>
          <ActionsSkeleton />
        </div>
        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-4 border-t border-border pt-5 lg:grid-cols-4">
          {[0, 1, 2, 3].map((fact) => (
            <div key={fact} className="flex items-start gap-3">
              <Bone className="mt-0.5 size-4 shrink-0 rounded" />
              <div className="flex-1">
                <Line size="xs" className="w-16" />
                <Line box="mt-0.5" className="w-28" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className={cn(panel, "divide-y divide-border")}>
          <SectionSkeleton title="w-32">
            {/* Three short paragraphs, a blank line between them. */}
            <div className="mt-3 space-y-[24.375px]">
              {[
                ["w-full", "w-3/4"],
                ["w-full", "w-1/2"],
                ["w-full", "w-2/3"],
              ].map((paragraph, index) => (
                <div key={index}>
                  {paragraph.map((width, line) => (
                    <Line key={line} box="h-[24.375px]" className={width} />
                  ))}
                  {/* Narrow screens wrap each paragraph onto more lines. */}
                  <Line box="h-[24.375px] sm:hidden" className="w-full" />
                  <Line box="h-[24.375px] sm:hidden" className="w-2/3" />
                </div>
              ))}
            </div>
          </SectionSkeleton>
          <SectionSkeleton title="w-64">
            <div className="mt-3 flex flex-wrap gap-2">
              {["w-16", "w-24", "w-24", "w-12", "w-28"].map((width, skill) => (
                <Bone key={skill} className={cn("h-[34px] rounded-lg", width)} />
              ))}
            </div>
          </SectionSkeleton>
          <SectionSkeleton title="w-48">
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {[0, 1, 2].map((step) => (
                <div key={step} className="flex gap-3 sm:flex-col">
                  <Bone className="size-7 shrink-0" />
                  <div className="flex-1">
                    <Line className="w-32" />
                    <div className="mt-1">
                      <Line box="h-[22.75px]" className="w-full" />
                      <Line box="h-[22.75px]" className="w-3/4" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </SectionSkeleton>
          <SectionSkeleton title="w-44">
            <div className="mt-4 flex items-center gap-3">
              <Bone className="size-11 shrink-0 rounded-xl" />
              <div className="flex-1">
                <Line size="base" className="w-36" />
                <Line className="w-28" />
              </div>
            </div>
            <div className="mt-4">
              <Line box="h-[24.375px]" className="w-full" />
              <Line box="h-[24.375px]" className="w-1/2" />
            </div>
            <Bone className="mt-5 h-[4.25rem] w-full rounded-xl" />
            <Line box="mt-4" className="w-80 max-w-full" />
          </SectionSkeleton>
        </div>

        <div className={cn(panel, "p-5 sm:p-6")}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <Line size="base" className="w-28" />
              <Line box="mt-0.5" className="w-20" />
            </div>
            <Bone className="h-9 w-20 rounded-lg" />
          </div>
          <Bone className="mt-3 h-1.5 w-full" />
          <ul className="mt-5 divide-y border-t border-border pt-5">
            {[0, 1, 2, 3, 4, 5].map((row) => (
              <li key={row} className="space-y-2 py-4 first:pt-0 last:pb-0">
                <Line className="w-40" />
                <Bone className="h-1 w-full" />
                <Line size="xs" box="h-[19.5px]" className="w-full" />
                {row % 2 === 0 && <Line size="xs" box="h-[19.5px]" className="w-1/3" />}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Loading>
  );
}
