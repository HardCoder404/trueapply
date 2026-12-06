import { Bone, Line, Loading } from "@/components/ui/skeleton";

// The apply page while it checks the role and the person's scores: the way
// back, the role, the heading, then the score card with a row per challenge.
export function ApplySkeleton() {
  return (
    <Loading className="mx-auto w-full max-w-2xl">
      <div className="flex min-h-11 items-center gap-1.5">
        <Bone className="size-3.5 rounded" />
        <Line className="w-44" />
      </div>
      <Bone className="mt-4 h-7 w-64" />
      <Line size="3xl" box="mt-3 sm:h-10" className="w-80 max-w-full" />
      <div className="mt-8 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <Bone className="h-7 w-40" />
          <Bone className="h-9 w-24 rounded-lg" />
        </div>
        <ul className="mt-5 divide-y divide-border">
          {[0, 1].map((row) => (
            <li key={row} className="flex items-center justify-between gap-4 py-3">
              <span className="flex-1">
                <Line className="w-56" />
                <Line size="xs" className="w-16" />
              </span>
              <Line className="w-8" />
            </li>
          ))}
        </ul>
        <Line size="xs" box="mt-4" className="w-full max-w-md" />
      </div>
    </Loading>
  );
}
