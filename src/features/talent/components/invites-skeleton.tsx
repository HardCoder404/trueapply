import { Bone, Line, Loading } from "@/components/ui/skeleton";

// Two invitation cards while they load: the role and its badges, then the
// offered range beside why they picked you.
export function InvitesSkeleton() {
  return (
    <Loading>
      <ul className="space-y-4">
        {[0, 1].map((card) => (
          <li
            key={card}
            className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
              <div className="min-w-0 flex-1">
                <Line size="lg" className="w-48" />
                <Line box="mt-0.5" className="w-80 max-w-full" />
              </div>
              <div className="flex gap-2">
                <Bone className="h-7 w-28" />
                <Bone className="h-7 w-20" />
              </div>
            </div>
            <div className="grid gap-5 border-t border-border bg-muted/40 p-5 sm:grid-cols-[auto_1fr] sm:gap-8 sm:p-6">
              <div className="sm:w-44">
                <Line size="xs" className="w-24" />
                <Line size="lg" box="mt-1" className="w-32" />
                <Bone className="mt-2 h-6 w-28" />
              </div>
              <div className="space-y-4">
                <div>
                  <Line size="xs" className="w-28" />
                  <Line size="base" box="mt-1" className="w-3/4" />
                </div>
                <Bone className="h-11 w-44" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </Loading>
  );
}
