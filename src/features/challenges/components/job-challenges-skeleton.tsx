import { Bone, Line, Loading } from "@/components/ui/skeleton";

const panel =
  "rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]";

// One challenge card: number, title, badges, two lines of task, the button.
function ChallengeCardSkeleton() {
  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] sm:flex-row sm:items-center sm:gap-6 sm:p-6">
      <div className="flex min-w-0 flex-1 gap-4">
        <Bone className="size-9 shrink-0" />
        <div className="min-w-0 flex-1 space-y-2">
          <Line size="base" className="w-56" />
          <div className="flex flex-wrap gap-1.5">
            <Bone className="h-6 w-16" />
            <Bone className="h-6 w-16" />
            <Bone className="h-6 w-14" />
            <Bone className="h-6 w-20" />
          </div>
          <div>
            <Line box="h-[22.75px]" className="w-full" />
            <Line box="h-[22.75px]" className="w-2/3" />
          </div>
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 sm:items-end">
        <Line size="2xl" className="w-16" />
        <Bone className="h-10 w-28" />
      </div>
    </div>
  );
}

// The challenges page of a role: breadcrumb, heading, the cards, and the
// progress and rules panels beside them.
export function JobChallengesSkeleton() {
  return (
    <Loading>
      <Line className="w-72" />
      <div className="mt-6">
        <Line size="2xl" box="sm:h-9" className="w-96 max-w-full" />
        <div className="mt-2 max-w-2xl">
          <Line box="h-[24.375px]" className="w-full" />
          <Line box="h-[24.375px]" className="w-2/3" />
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="grid gap-4">
          {[0, 1, 2].map((card) => (
            <ChallengeCardSkeleton key={card} />
          ))}
        </div>

        <div className="space-y-4">
          <div className={panel}>
            <Line className="w-28" />
            <Line size="2xl" box="mt-3" className="w-32" />
            <Bone className="mt-3 h-1.5 w-full" />
            <Line box="mt-4 h-7" className="w-48" />
            <Bone className="mt-4 h-10 w-full" />
          </div>
          <div className={panel}>
            <Line className="w-28" />
            <ul className="mt-3 space-y-3">
              {[3, 3, 3, 4, 3, 2].map((lines, rule) => (
                <li key={rule} className="flex gap-3">
                  <Bone className="mt-0.5 size-4 shrink-0 rounded" />
                  <div className="flex-1">
                    {Array.from({ length: lines }, (_, line) => (
                      <Line
                        key={line}
                        box="h-[22.75px]"
                        className={line === lines - 1 ? "w-1/2" : "w-full"}
                      />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Loading>
  );
}
