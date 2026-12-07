import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const card = "rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7";

// The company page with its sections empty, same spans and heights.
export function CompanyProfileSkeleton() {
  return (
    <Loading className="space-y-6">
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="flex min-h-80 flex-col rounded-3xl bg-ink p-6 sm:p-8 lg:col-span-7">
          <Bone className="size-20 rounded-2xl opacity-30 sm:size-24" />
          <Line size="4xl" box="mt-8 sm:h-12" className="w-64 opacity-30 sm:w-80" />
          <Line size="lg" box="mt-2" className="w-full max-w-md opacity-30" />
          <div className="mt-5 flex gap-2">
            <Bone className="h-7 w-28 opacity-30" />
            <Bone className="h-7 w-20 opacity-30" />
            <Bone className="h-7 w-24 opacity-30" />
          </div>
          <div className="mt-auto flex gap-2.5 pt-7">
            <Bone className="h-11 w-44 opacity-30" />
            <Bone className="h-11 w-28 opacity-30" />
          </div>
        </div>
        <div className="flex min-h-80 flex-col justify-end rounded-3xl bg-secondary lg:col-span-5">
          <div className="m-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl sm:m-4">
            {[0, 1, 2, 3].map((stat) => (
              <div key={stat} className="bg-card p-4">
                <Line size="xs" className="w-24" />
                <Line size="2xl" box="mt-1" className="w-14" />
                <Line size="xs" box="mt-0.5" className="w-32" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className={cn(card, "lg:col-span-8")}>
          <Line size="lg" className="w-48" />
          <div className="mt-4 space-y-1">
            <Line size="base" className="w-full" />
            <Line size="base" className="w-full" />
            <Line size="base" className="w-2/3" />
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2">
            <Bone className="h-24 rounded-2xl" />
            <Bone className="h-24 rounded-2xl" />
          </div>
        </div>
        <div className={cn(card, "space-y-4 lg:col-span-4")}>
          <Line size="lg" className="w-32" />
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <Line key={row} className="w-full" />
          ))}
        </div>
      </div>

      <div className={card}>
        <Line size="lg" className="w-36" />
        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <Bone className="h-36 rounded-2xl" />
          <Bone className="h-36 rounded-2xl" />
        </div>
      </div>
    </Loading>
  );
}
