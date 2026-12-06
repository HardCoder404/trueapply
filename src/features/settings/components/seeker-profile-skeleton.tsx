import type { ReactNode } from "react";

import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

// A profile card while it loads: its title, then the given outline.
function Section({
  title,
  action = false,
  className,
  children,
}: {
  // Width of the title.
  title: string;
  action?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn(card, className)}>
      <div className="flex items-center justify-between gap-3">
        <Line size="lg" className={title} />
        {action && <Bone className="size-9" />}
      </div>
      <div className="mt-4">{children}</div>
    </div>
  );
}

// One job, school or project row: a logo and three lines.
function Entry({ last = false }: { last?: boolean }) {
  return (
    <li className={cn("flex gap-4", !last && "border-b border-border pb-5")}>
      <Bone className="size-12 shrink-0" />
      <div className="flex-1">
        <Line size="base" className="w-1/2" />
        <Line className="w-1/3" />
        <Line className="w-2/5" />
        <Line size="base" box="mt-2" className="w-full" />
      </div>
    </li>
  );
}

// A row of the details and contact cards: an icon tile, a label, a value.
function Fact() {
  return (
    <li className="flex items-center gap-3 border-b border-border py-3 last:border-0">
      <Bone className="size-10 shrink-0 rounded-xl" />
      <div className="flex-1">
        <Line size="xs" className="w-20" />
        <Line size="base" className="w-32" />
      </div>
    </li>
  );
}

// The seeker's own profile while it loads, in the same two columns: the cover
// card and the story on the left, status and details in the rail on the right,
// and who can see what underneath.
export function SeekerProfileSkeleton() {
  return (
    <Loading className="space-y-5">
      <div className="grid gap-5 *:min-w-0 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          <div className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            <Bone className="h-40 w-full rounded-none sm:h-56 xl:h-64" />
            <div className="px-5 pb-6 sm:px-8 sm:pb-7">
              <div className="flex items-end justify-between gap-6">
                <span className="relative -mt-14 block shrink-0 rounded-full ring-4 ring-card sm:-mt-16">
                  <Bone className="size-28 sm:size-32" />
                </span>
                <div className="flex gap-1 self-start pt-3">
                  <Bone className="size-10" />
                  <Bone className="size-10" />
                </div>
              </div>
              <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-10">
                <div className="min-w-0">
                  <Line size="3xl" box="mt-4 sm:h-10" className="w-56" />
                  <Line size="lg" box="mt-1" className="w-64" />
                  <Line box="mt-3" className="w-80 max-w-full" />
                  <Line box="mt-2" className="w-72 max-w-full" />
                </div>
                <ul className="mt-5 space-y-3 xl:mt-4">
                  {[0, 1].map((org) => (
                    <li key={org} className="flex items-center gap-3">
                      <Bone className="size-10 shrink-0 rounded-xl" />
                      <div>
                        <Line className="w-36" />
                        <Line className="w-44" />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-y-5 border-t border-border pt-5 sm:grid-cols-4">
                {[0, 1, 2, 3].map((number) => (
                  <div key={number}>
                    <Line size="3xl" box="h-8 sm:h-9" className="w-16" />
                    <Line box="mt-0.5" className="w-24" />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <Section title="w-20">
            <Line size="base" className="w-full" />
            <Line size="base" className="w-1/2" />
          </Section>
          <Section title="w-40" action>
            <ul className="space-y-5">
              <Entry />
              <Entry last />
            </ul>
          </Section>
          <Section title="w-40" action>
            <ul>
              <Entry last />
            </ul>
          </Section>
          <Section title="w-36" action>
            <ul className="space-y-4">
              {[0, 1].map((project) => (
                <li
                  key={project}
                  className="grid gap-4 rounded-2xl border border-border p-4 sm:grid-cols-[13rem_minmax(0,1fr)]"
                >
                  <Bone className="aspect-video w-full rounded-xl" />
                  <div className="space-y-2.5">
                    <Line size="base" className="w-2/3" />
                    <Line className="w-1/3" />
                    <Line className="w-1/2" />
                    <Bone className="h-9 w-20" />
                  </div>
                </li>
              ))}
            </ul>
          </Section>
          <Section title="w-16">
            <div className="flex flex-wrap gap-2">
              {["w-20", "w-24", "w-28", "w-24", "w-32", "w-20"].map((width, badge) => (
                <Bone key={badge} className={cn("h-8", width)} />
              ))}
            </div>
            <Line size="xs" box="mt-4" className="w-2/3" />
          </Section>
          <Section title="w-44">
            <div className="flex flex-wrap gap-2">
              <Bone className="h-8 w-36" />
              <Bone className="h-8 w-36" />
            </div>
          </Section>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:bottom-5 lg:self-end">
          <Section title="w-36">
            <div className="flex items-baseline justify-between gap-3">
              <Line className="w-36" />
              <Line size="2xl" className="w-16" />
            </div>
            <Bone className="mt-2 h-2" />
            <Bone className="mt-5 h-[5.75rem] w-full rounded-2xl" />
          </Section>
          <Section title="w-20">
            <ul>
              {Array.from({ length: 6 }, (_, row) => (
                <Fact key={row} />
              ))}
            </ul>
          </Section>
          <Section title="w-32">
            <Line className="w-full" />
            <Line className="w-2/3" />
            <ul className="mt-3">
              {[0, 1, 2].map((row) => (
                <Fact key={row} />
              ))}
            </ul>
          </Section>
          <Section title="w-32">
            <ul className="grid gap-3">
              {[0, 1].map((file) => (
                <li key={file}>
                  <Bone className="h-[4.75rem] w-full rounded-2xl" />
                </li>
              ))}
              <li className="space-y-1 px-1">
                <Line className="w-full" />
                <Line className="w-full" />
                <Line className="w-1/2" />
              </li>
            </ul>
          </Section>
        </aside>
      </div>

      <Section title="w-40">
        <ul className="grid gap-3 md:grid-cols-3">
          {[0, 1, 2].map((sight) => (
            <li key={sight}>
              <Bone className="h-28 w-full rounded-2xl" />
            </li>
          ))}
        </ul>
      </Section>
    </Loading>
  );
}
