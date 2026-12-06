import { PanelSkeleton } from "@/components/charts/chart-skeletons";
import { Bone, Line, Loading } from "@/components/ui/skeleton";

// Insights while they load: readiness with its bars, the skills board beside
// the fix-first list, the application funnel and the attempt table.
export function SeekerInsightsSkeleton() {
  return (
    <Loading className="space-y-5">
      <div className="grid gap-8 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <Bone className="h-7 w-32" />
          <Line size="2xl" box="mt-4 sm:h-9" className="w-4/5" />
          <div className="mt-2 space-y-0.5">
            <Line className="w-full" />
            <Line className="w-3/5" />
          </div>
          <Bone className="mt-6 h-3 w-full" />
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5">
            {[0, 1, 2, 3].map((band) => (
              <li key={band}>
                <Line className="w-24" />
              </li>
            ))}
          </ul>
        </div>
        <div>
          <Line size="xs" className="w-full" />
          <ul className="mt-3 space-y-3.5">
            {Array.from({ length: 6 }, (_, skill) => (
              <li key={skill}>
                <Line className="w-full" />
                <Bone className="mt-1.5 h-2.5" />
              </li>
            ))}
          </ul>
          <Line size="xs" box="mt-4" className="w-64" />
        </div>
        <div className="grid gap-2.5 sm:grid-cols-3 lg:col-span-2">
          {[0, 1, 2].map((figure) => (
            <div
              key={figure}
              className="flex items-center gap-3 rounded-2xl bg-secondary/60 p-4"
            >
              <Bone className="size-9 shrink-0 rounded-xl" />
              <div className="flex-1">
                <Line size="xs" className="w-24" />
                <Line size="base" className="w-20" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-5 *:min-w-0 lg:grid-cols-3">
        <PanelSkeleton label="w-44" note className="lg:col-span-2">
          <div className="grid flex-1 gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((box) => (
              <div key={box} className="rounded-2xl bg-secondary/60 p-4">
                <Line size="base" className="w-40" />
                <Line size="xs" box="mt-0.5" className="w-56 max-w-full" />
                <div className="mt-3 flex flex-wrap gap-2">
                  <Bone className="h-8 w-24" />
                  <Bone className="h-8 w-28" />
                </div>
              </div>
            ))}
          </div>
        </PanelSkeleton>
        <PanelSkeleton label="w-32" note>
          <ol className="flex flex-1 flex-col gap-2.5">
            {[0, 1, 2].map((skill) => (
              <li
                key={skill}
                className="flex items-center gap-3 rounded-2xl border border-border p-3"
              >
                <Bone className="size-8 shrink-0" />
                <div className="flex-1">
                  <Line size="base" className="w-24" />
                  <Line size="xs" className="w-40" />
                </div>
              </li>
            ))}
            <Bone className="h-10 w-full" />
          </ol>
        </PanelSkeleton>
      </div>

      <PanelSkeleton label="w-44" action="w-16" note>
        <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((step) => (
            <li key={step} className="rounded-2xl bg-secondary/60 p-4">
              <Line className="w-24" />
              <Line size="2xl" box="mt-1 sm:h-9" className="w-10" />
              <Bone className="mt-3 h-2" />
              <Line size="xs" box="mt-2.5" className="w-32 max-w-full" />
            </li>
          ))}
        </ol>
      </PanelSkeleton>

      <PanelSkeleton label="w-40" note>
        <Line size="xs" box="hidden md:flex" className="w-full" />
        <ul className="divide-y divide-border md:mt-2">
          {Array.from({ length: 6 }, (_, row) => (
            <li
              key={row}
              className="flex items-center justify-between gap-4 py-3 first:pt-0 md:grid md:grid-cols-[2fr_2.3fr_1.2fr_1.8fr_auto] md:first:pt-3"
            >
              <div>
                <Line className="w-24" />
                <Line size="xs" className="w-32" />
              </div>
              {/* The attempts, as dots on a line. */}
              <Bone className="hidden h-2 w-40 md:block" />
              <Line box="hidden md:flex" className="w-24" />
              <Line box="hidden md:flex" className="w-28" />
              <Line size="lg" className="w-16" />
            </li>
          ))}
        </ul>
      </PanelSkeleton>
    </Loading>
  );
}
