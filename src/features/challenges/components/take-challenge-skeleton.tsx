import { Bone, Line, Loading } from "@/components/ui/skeleton";

// The workspace while the attempt loads: the task on the left with its title
// and badges, the editor on the right, both the height of the window.
export function TakeChallengeSkeleton() {
  return (
    <Loading className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:h-[calc(100dvh-6rem-1px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <div className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)] lg:flex lg:min-h-0 lg:flex-col">
        <div className="border-b border-border p-5 sm:p-6">
          <Line className="w-40" />
          <Line size="xl" box="mt-3 sm:h-8" className="w-72 max-w-full" />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Bone className="h-6 w-16" />
            <Bone className="h-6 w-20" />
            <Bone className="h-6 w-14" />
          </div>
        </div>
        <div className="space-y-6 p-5 sm:p-6">
          {[
            ["w-full", "w-full", "w-2/3"],
            ["w-full", "w-3/4"],
            ["w-1/2", "w-2/3", "w-3/5", "w-1/2"],
          ].map((paragraph, index) => (
            <div key={index}>
              {paragraph.map((width, line) => (
                <Line key={line} box="h-[22.75px]" className={width} />
              ))}
            </div>
          ))}
        </div>
      </div>
      {/* The editor, dark when it lands. */}
      <Bone className="min-h-[26rem] rounded-2xl lg:h-full lg:min-h-0" />
    </Loading>
  );
}
