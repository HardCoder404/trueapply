import { Bone, Line, Loading } from "@/components/ui/skeleton";

// A result while it loads: the role badge and title, the score panel beside
// the four graded parts and the feedback, the submission bar, the buttons.
export function ChallengeResultSkeleton() {
  return (
    <Loading className="mx-auto w-full max-w-[86rem] space-y-8 py-4 sm:py-6">
      <div>
        <Bone className="h-7 w-80 max-w-full" />
        <Line size="2xl" box="mt-3 sm:h-9" className="w-96 max-w-full" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* The dark score panel. */}
        <Bone className="h-[9.5rem] rounded-3xl lg:h-auto" />
        <div className="space-y-6">
          <ul className="grid gap-4 sm:grid-cols-2">
            {[0, 1, 2, 3].map((part) => (
              <li key={part} className="space-y-2">
                <Line className="w-full" />
                <Bone className="h-2 w-full" />
              </li>
            ))}
          </ul>
          <div>
            <Line box="h-[24.375px]" className="w-3/4" />
            {/* The feedback runs to more lines on a phone. */}
            <Line box="h-[24.375px] sm:hidden" className="w-full" />
            <Line box="h-[24.375px] sm:hidden" className="w-1/3" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[2, 1].map((points, side) => (
              <div key={side}>
                <Bone className="h-7 w-28" />
                <ul className="mt-3 space-y-2">
                  {Array.from({ length: points }, (_, point) => (
                    <Line key={point} className="w-56" />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <Bone className="h-[50px] w-full rounded-3xl" />

      <div className="flex flex-wrap gap-3">
        <Bone className="h-11 w-60" />
        <Bone className="h-11 w-44" />
      </div>
    </Loading>
  );
}
