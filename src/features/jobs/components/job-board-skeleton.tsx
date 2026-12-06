import { Bone, Line, Loading } from "@/components/ui/skeleton";

// One job card with its parts in place: company, title and pay, skill chips,
// the Reality Score strip, four facts, two lines of description, the button.
export function JobCardSkeleton() {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-[0_1px_2px_rgb(16_24_40/0.04),0_8px_24px_-12px_rgb(16_24_40/0.12)]">
      <div className="flex items-start gap-3">
        <Bone className="size-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <Line className="w-32" />
          <Line size="xs" box="mt-0.5" className="w-20" />
        </div>
        <Bone className="h-5 w-14" />
      </div>
      <Line size="base" box="mt-4" className="w-48" />
      <Line box="mt-1" className="w-32" />
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Bone className="h-6 w-16" />
        <Bone className="h-6 w-20" />
        <Bone className="h-6 w-20" />
        <Bone className="h-6 w-44" />
      </div>
      <Bone className="mt-4 h-[3.25rem] w-full rounded-xl" />
      <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-2 min-[360px]:grid-cols-2">
        {[0, 1, 2, 3].map((fact) => (
          <Line key={fact} className="w-24" />
        ))}
      </div>
      <div className="mt-3">
        <Line box="h-[22.75px]" className="w-full" />
        <Line box="h-[22.75px]" className="w-3/4" />
      </div>
      <div className="mt-auto pt-4">
        <Bone className="h-10 w-full" />
      </div>
    </div>
  );
}

// The board under its heading: the search bar and filter pills, the count,
// then a page of cards.
export function JobBoardSkeleton() {
  return (
    <Loading>
      <div className="mx-auto w-full max-w-5xl">
        <div className="mx-auto flex max-w-4xl flex-col gap-2 rounded-[2rem] border border-border bg-card p-2 shadow-lift sm:flex-row sm:items-center sm:rounded-full sm:pl-5">
          <div className="flex h-11 items-center gap-3 px-3 sm:flex-1 sm:px-0">
            <Bone className="size-5 shrink-0" />
            <Line className="w-36" />
          </div>
          <div className="flex h-11 items-center gap-3 px-3 sm:flex-1 sm:px-4">
            <Bone className="size-5 shrink-0" />
            <Line className="w-20" />
          </div>
          <Bone className="h-12 w-full shrink-0 sm:w-32" />
        </div>
        <div className="-mx-4 mt-4 flex items-center gap-2 overflow-hidden px-4 py-1 sm:mx-0 sm:px-0 lg:justify-center">
          {["w-36", "w-36", "w-32", "w-32", "w-32", "w-40"].map((width, pill) => (
            <Bone key={pill} className={`h-10 shrink-0 ${width}`} />
          ))}
        </div>
        <div className="mt-4 flex flex-col-reverse gap-3 border-t border-border pt-4 sm:flex-row sm:items-start sm:justify-between">
          <Line box="my-2" className="w-48" />
          <Bone className="h-10 w-48 self-start" />
        </div>
      </div>

      <Line box="mt-12" className="w-24" />
      <ul className="mt-5 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, card) => (
          <li key={card} className="min-w-0">
            <JobCardSkeleton />
          </li>
        ))}
      </ul>
    </Loading>
  );
}
