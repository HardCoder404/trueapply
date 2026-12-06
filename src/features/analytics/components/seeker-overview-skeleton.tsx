import { PanelSkeleton, StatTilesSkeleton } from "@/components/charts/chart-skeletons";
import { Bone, Line, Loading } from "@/components/ui/skeleton";

const card = "rounded-3xl border border-border bg-card shadow-soft";

// The seeker overview while it loads, block for block: the three header
// panels, the four numbers, the two charts, next steps, skills and the
// challenge list.
export function SeekerOverviewSkeleton() {
  return (
    <Loading className="space-y-4 lg:space-y-5">
      <div className="grid gap-4 *:min-w-0 md:grid-cols-12 lg:gap-5">
        <div
          className={`${card} flex flex-col justify-center p-6 sm:p-8 md:col-span-7 xl:col-span-5`}
        >
          <div className="flex items-center gap-4">
            <Bone className="size-16 shrink-0 sm:size-20" />
            <div className="flex-1">
              <Line className="w-28" />
              <Line size="3xl" box="sm:h-10" className="w-40" />
            </div>
          </div>
          <Line size="lg" box="mt-5" className="w-3/4" />
          <div className="mt-4 flex flex-wrap gap-2">
            <Bone className="h-7 w-32" />
            <Bone className="h-7 w-20" />
            <Bone className="h-7 w-24" />
            <Bone className="h-7 w-28" />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Bone className="h-11 w-40" />
            <Bone className="h-11 w-36" />
            <Bone className="h-11 w-24" />
          </div>
        </div>

        <div
          className={`${card} flex flex-col items-center justify-center p-6 md:col-span-5 xl:col-span-3`}
        >
          <Bone className="h-7 w-44" />
          {/* The dial. */}
          <Bone className="mt-5 aspect-[4/3] w-full max-w-52 rounded-[45%]" />
          <Line box="mt-2" className="w-48" />
          <Bone className="mt-4 h-7 w-36" />
        </div>

        <div
          className={`${card} @container flex flex-col justify-center p-6 sm:p-7 md:col-span-12 xl:col-span-4`}
        >
          <div className="grid gap-5 @xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1fr)] @xl:items-center @xl:gap-10">
            <div>
              <Bone className="h-7 w-28" />
              <Line size="xl" box="mt-4" className="w-44" />
              <Line box="mt-1" className="w-full" />
              <Line className="w-1/3" />
            </div>
            <div>
              <Bone className="h-12 w-full" />
              <div className="mt-4 flex flex-wrap gap-2">
                <Bone className="h-9 w-56" />
                <Bone className="h-9 w-48" />
                <Bone className="h-9 w-40" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <StatTilesSkeleton />

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-12 lg:gap-5">
        <PanelSkeleton label="w-32" action="w-16" note className="lg:col-span-8">
          <div className="flex gap-6">
            <Line className="w-28" />
            <Line className="w-24" />
          </div>
          <Bone className="mt-4 h-[17.5rem] w-full rounded-2xl" />
        </PanelSkeleton>
        <PanelSkeleton label="w-40" action="w-16" note className="lg:col-span-4">
          <div className="flex flex-1 flex-wrap items-center justify-center gap-6">
            <Bone className="size-40 shrink-0" />
            <ul className="w-44 space-y-3">
              {Array.from({ length: 6 }, (_, row) => (
                <li key={row}>
                  <Line className="w-full" />
                </li>
              ))}
            </ul>
          </div>
        </PanelSkeleton>
      </div>

      <PanelSkeleton label="w-24">
        <ol className="flex flex-wrap gap-3">
          {[0, 1].map((step) => (
            <li key={step} className="min-w-0 flex-1 basis-56">
              <div className="flex h-full items-center gap-4 rounded-2xl border border-border p-5">
                <Bone className="size-12 shrink-0" />
                <div className="flex-1">
                  <Line size="xs" className="w-24" />
                  <Line size="base" box="mt-1" className="w-3/5" />
                  <Line box="mt-1" className="w-2/5" />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </PanelSkeleton>

      <PanelSkeleton label="w-44" action="w-20" note>
        <ul className="flex flex-wrap gap-3">
          {Array.from({ length: 6 }, (_, skill) => (
            <li key={skill} className="min-w-0 flex-1 basis-64">
              <div className="rounded-2xl border border-border p-4">
                <div className="flex items-center gap-4">
                  <Bone className="size-16 shrink-0" />
                  <div className="flex-1">
                    <Line size="base" className="w-24" />
                    <Line className="w-32" />
                  </div>
                </div>
                <Bone className="mt-3 h-6 w-48" />
              </div>
            </li>
          ))}
        </ul>
      </PanelSkeleton>

      <PanelSkeleton label="w-24" action="w-36">
        <Bone className="hidden h-10 w-full rounded-xl xl:block" />
        <ul className="divide-y divide-border">
          {Array.from({ length: 6 }, (_, row) => (
            <li
              key={row}
              className="flex items-center gap-5 py-3.5 first:pt-0 last:pb-0 xl:px-3 xl:first:pt-3.5"
            >
              <div className="min-w-0 flex-1">
                <Line size="base" className="w-3/5 xl:w-2/5" />
                <Line className="w-2/5 xl:w-1/4" />
              </div>
              <Line size="lg" className="w-20" />
            </li>
          ))}
        </ul>
      </PanelSkeleton>
    </Loading>
  );
}
