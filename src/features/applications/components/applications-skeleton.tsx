import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const rowGrid =
  "grid grid-cols-2 items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.6fr)_7rem_4.5rem_7rem_7rem] lg:gap-6";

// The filter pills and the table while they load, row for row.
export function ApplicationsSkeleton() {
  return (
    <Loading className="space-y-4">
      <div className="flex gap-2 overflow-hidden">
        {["w-16", "w-32", "w-32", "w-24", "w-32"].map((width, pill) => (
          <Bone key={pill} className={cn("h-9 shrink-0", width)} />
        ))}
      </div>
      <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="hidden border-b border-border bg-muted/40 px-6 py-3 lg:block">
          <Line size="xs" className="w-1/3" />
        </div>
        <ul className="divide-y divide-border">
          {[0, 1, 2].map((row) => (
            <li key={row} className={rowGrid}>
              <div className="col-span-2 flex items-center gap-3.5 lg:col-span-1">
                <Bone className="size-12 shrink-0" />
                <div className="flex-1">
                  <Line size="base" className="w-44 max-w-full" />
                  <Line className="w-36 max-w-full" />
                </div>
              </div>
              {/* The five stage dots and their names. */}
              <div className="col-span-2 lg:col-span-1">
                <Bone className="h-6 w-full" />
                <Line size="xs" box="mt-1" className="w-full" />
              </div>
              {[0, 1, 2].map((cell) => (
                <div key={cell} className="lg:flex lg:justify-center">
                  <Line size="xs" box="lg:hidden" className="w-12" />
                  <Line className="w-20" />
                </div>
              ))}
              <Bone className="h-9 w-28 lg:justify-self-center" />
            </li>
          ))}
        </ul>
      </div>
    </Loading>
  );
}
