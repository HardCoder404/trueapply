import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import { cardTile } from "./portfolio-view";

// The bento grid of the portfolio with its tiles empty: same spans, same
// heights, so nothing moves when the page lands.
export function PortfolioSkeleton() {
  return (
    <Loading className="grid gap-4 md:grid-cols-2 xl:grid-cols-12">
      <div
        className={cn(
          cardTile,
          "flex min-h-80 flex-col p-6 sm:p-8 md:col-span-2 xl:col-span-6 xl:row-span-2",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <Bone className="size-20 rounded-2xl sm:size-24" />
          <Bone className="h-9 w-36" />
        </div>
        <div className="mt-auto pt-10">
          <Line size="4xl" box="sm:h-12" className="w-64 sm:w-80" />
          <Line size="lg" box="mt-2" className="w-full max-w-md" />
          <Bone className="mt-5 h-8 w-24" />
        </div>
      </div>

      {/* Best score, works at, open to, in numbers. */}
      <div className={cn(cardTile, "xl:col-span-3")}>
        <Line size="xs" className="w-24" />
        <div className="mt-4 flex items-center gap-4">
          <Bone className="size-28 shrink-0" />
          <div className="flex-1 space-y-1">
            <Line size="lg" className="w-24" />
            <Line className="w-16" />
            <Line size="xs" box="mt-2" className="w-28" />
          </div>
        </div>
      </div>
      <div className={cn(cardTile, "xl:col-span-3")}>
        <Line size="xs" className="w-20" />
        <div className="mt-4 flex items-center gap-3">
          <Bone className="size-14 shrink-0 rounded-2xl" />
          <div className="flex-1">
            <Line size="base" className="w-32" />
            <Line className="w-24" />
            <Line size="xs" className="w-28" />
          </div>
        </div>
        <Line box="mt-4" className="w-24" />
      </div>
      <div className={cn(cardTile, "xl:col-span-3")}>
        <Line size="xs" className="w-20" />
        <div className="mt-4 flex flex-wrap gap-2">
          <Bone className="h-8 w-20" />
          <Bone className="h-8 w-32" />
          <Bone className="h-8 w-36" />
        </div>
        <Line box="mt-4" className="w-48" />
      </div>
      <div className={cn(cardTile, "flex flex-col xl:col-span-3")}>
        <Line size="xs" className="w-24" />
        <div className="mt-auto grid grid-cols-3 gap-3 pt-4">
          {[0, 1, 2].map((figure) => (
            <div key={figure}>
              <Line size="2xl" className="w-12" />
              <Line size="xs" box="mt-1" className="w-16" />
            </div>
          ))}
        </div>
      </div>

      {/* Skills and About. */}
      <div className={cn(cardTile, "md:col-span-2 xl:col-span-8")}>
        <Line size="xs" className="w-28" />
        <Line size="xl" box="mt-1" className="w-56" />
        <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-center">
          {/* The radar. */}
          <Bone className="mx-auto aspect-square w-full max-w-64" />
          <ul className="grid gap-y-3.5">
            {Array.from({ length: 6 }, (_, row) => (
              <li key={row}>
                <Line className="w-full" />
                <Bone className="mt-1.5 h-1.5" />
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className={cn(cardTile, "md:col-span-2 xl:col-span-4")}>
        <Line size="xs" className="w-16" />
        <Line size="xl" box="mt-1" className="w-36" />
        <div className="mt-4 space-y-1">
          <Line size="lg" className="w-full" />
          <Line size="lg" className="w-full" />
          <Line size="lg" className="w-2/3" />
        </div>
      </div>

      {/* Two projects. */}
      {[0, 1].map((project) => (
        <div
          key={project}
          className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft md:col-span-2 xl:col-span-6"
        >
          <Bone className="aspect-video w-full rounded-none" />
          <div className="space-y-3 p-6">
            <Line size="xs" className="w-40" />
            <Line size="lg" className="w-3/4" />
            <div className="space-y-1">
              <Line size="base" className="w-full" />
              <Line size="base" className="w-1/2" />
            </div>
            <Line className="w-48" />
            <div className="flex gap-2 pt-1">
              <Bone className="h-9 w-28" />
              <Bone className="h-9 w-20" />
            </div>
          </div>
        </div>
      ))}

      {/* Journey, and how scores are earned. */}
      <div className={cn(cardTile, "md:col-span-2 xl:col-span-7")}>
        <Line size="xs" className="w-20" />
        <Line size="xl" box="mt-1" className="w-40" />
        <ol className="mt-6 space-y-7">
          {[0, 1].map((stop) => (
            <li key={stop} className="flex gap-4">
              <Bone className="size-11 shrink-0 rounded-xl" />
              <div className="flex-1">
                <Line size="base" className="w-56" />
                <Line className="w-40" />
                <Line className="w-64" />
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className={cn(cardTile, "md:col-span-2 xl:col-span-5")}>
        <Line size="xs" className="w-24" />
        <Line size="xl" box="mt-1" className="w-64" />
        <ol className="mt-5 grid gap-4 md:grid-cols-3 xl:grid-cols-1">
          {[0, 1, 2].map((step) => (
            <li key={step} className="flex gap-3">
              <Bone className="size-7 shrink-0" />
              <div className="flex-1">
                <Line className="w-32" />
                <Line className="w-full" />
              </div>
            </li>
          ))}
        </ol>
        <Bone className="mt-6 h-10 w-40" />
      </div>
    </Loading>
  );
}
