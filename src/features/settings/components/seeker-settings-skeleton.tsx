import { Bone, Line, Loading } from "@/components/ui/skeleton";

// One switch row: its title and a line under it, the switch on the right.
// On a phone the text wraps, so it gets a few more lines there.
function Toggle({ lines = 1, phone = 2 }: { lines?: number; phone?: number }) {
  return (
    <div className="flex items-start justify-between gap-6 py-4 first:pt-0">
      <div className="flex-1">
        <Line size="base" className="w-48 max-w-full" />
        {Array.from({ length: lines }, (_, line) => (
          <Line key={line} className={line === lines - 1 ? "w-2/3" : "w-full"} />
        ))}
        {Array.from({ length: phone }, (_, line) => (
          <Line key={line} box="sm:hidden" className="w-full" />
        ))}
      </div>
      <Bone className="h-6 w-11 shrink-0" />
    </div>
  );
}

// Settings while they load: the switches on the left, the account card and
// the page links on the right.
export function SeekerSettingsSkeleton() {
  return (
    <Loading className="grid gap-5 *:min-w-0 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <div className="flex h-full flex-col divide-y divide-border overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
          <div className="p-5 sm:p-7">
            <Line size="lg" className="w-28" />
            <Line box="mt-1" className="w-64 max-w-full" />
            <div className="mt-5">
              <Toggle lines={2} phone={4} />
            </div>
          </div>
          <div className="flex-1 p-5 sm:p-7">
            <Line size="lg" className="w-44" />
            <Line box="mt-1" className="w-40" />
            <div className="mt-5 divide-y divide-border">
              <Toggle />
              <Toggle />
              <div className="space-y-1 pt-4">
                <Line size="xs" className="w-full" />
                <Line size="xs" box="sm:hidden" className="w-full" />
                <Line size="xs" box="sm:hidden" className="w-full" />
                <Line size="xs" className="w-1/3" />
              </div>
            </div>
          </div>
          <div className="bg-secondary/50 px-5 py-4 sm:px-7">
            <Bone className="h-11 w-36" />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:col-span-5">
        <div className="rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7">
          <Line size="lg" className="w-28" />
          <Line box="mt-4" className="w-20" />
          <Line size="lg" className="w-64 max-w-full" />
          <Bone className="mt-2 h-6 w-28" />
          <div className="mt-5 space-y-0.5">
            <Line className="w-full" />
            <Line className="w-1/2" />
          </div>
          <div className="mt-6 flex gap-3">
            <Bone className="h-11 w-40" />
            <Bone className="h-11 w-28" />
          </div>
        </div>

        <div className="flex-1 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7">
          <Line size="lg" className="w-28" />
          <Line box="mt-1" className="w-64 max-w-full" />
          <ul className="mt-5 divide-y divide-border">
            {[0, 1, 2].map((link) => (
              <li
                key={link}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Bone className="size-10 shrink-0 rounded-xl" />
                <div className="flex-1">
                  <Line size="base" className="w-32" />
                  <Line className="w-56 max-w-full" />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Loading>
  );
}
