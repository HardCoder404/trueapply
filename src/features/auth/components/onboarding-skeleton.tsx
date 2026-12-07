import { Bone, Line, Loading } from "@/components/ui/skeleton";

// The set-up screen while it loads: the dark panel with the two choices on
// the left, the details card on the right.
export function OnboardingSkeleton() {
  return (
    <Loading className="grid w-full gap-4 lg:h-[min(42.5rem,calc(100dvh-4rem))] lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]">
      <div className="ink-panel flex flex-col rounded-3xl p-6 ring-1 ring-white/10 sm:p-7">
        <Bone className="h-6 w-24 rounded-full bg-white/10" />
        <Bone className="mt-4 h-9 w-64 bg-white/10" />
        <Bone className="mt-3 h-4 w-56 bg-white/10" />
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <Bone className="h-[4.5rem] rounded-2xl bg-white/10" />
          <Bone className="h-[4.5rem] rounded-2xl bg-white/10" />
        </div>
      </div>
      <div className="flex min-h-64 flex-col rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
        <Line box="h-7" className="w-48" />
        <Line size="xs" box="mt-1" className="w-72 max-w-full" />
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((field) => (
            <div key={field} className="space-y-2">
              <Line box="h-[19.25px]" className="w-28" />
              <Bone className="h-11" />
            </div>
          ))}
        </div>
      </div>
    </Loading>
  );
}
