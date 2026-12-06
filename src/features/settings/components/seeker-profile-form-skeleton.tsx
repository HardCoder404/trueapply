import type { ReactNode } from "react";

import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// A form card while it loads: its title and lead line, then its fields.
function Card({
  title,
  className,
  children,
}: {
  // Width of the title.
  title: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7",
        className,
      )}
    >
      <Line size="lg" className={title} />
      <Line box="mt-1" className="w-64 max-w-full" />
      {children}
    </div>
  );
}

// A label, the input under it and its hint.
function Field({ hint = true, className }: { hint?: boolean; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      <Line className="w-28" />
      <Bone className="h-11 w-full" />
      {hint && <Line size="xs" className="w-3/5" />}
    </div>
  );
}

// The edit form while it loads: the section list on the left, the cards on
// the right, each with as many fields as it will have.
export function SeekerProfileFormSkeleton() {
  return (
    <Loading className="grid gap-5 *:min-w-0 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[18rem_minmax(0,1fr)]">
      <div className="order-last rounded-3xl border border-border bg-card p-3 shadow-soft lg:order-none">
        <div className="hidden lg:block">
          <div className="px-3 pt-2 pb-4">
            <div className="flex justify-between gap-3">
              <Line className="w-28" />
              <Line className="w-10" />
            </div>
            <Bone className="mt-2 h-1.5" />
          </div>
          <ul className="space-y-0.5 border-t border-border pt-3">
            {Array.from({ length: 8 }, (_, part) => (
              <li key={part} className="flex h-11 items-center gap-3 px-3">
                <Bone className="size-4 shrink-0 rounded-md" />
                <Line className="w-24" />
                <Bone className="ml-auto size-5 shrink-0" />
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-2.5 lg:mt-3 lg:grid-cols-1 lg:border-t lg:border-border lg:px-1 lg:pt-4 lg:pb-1">
          <Bone className="h-11 w-full" />
          <Bone className="h-11 w-full" />
        </div>
      </div>

      <div className="space-y-5">
        <Card title="w-20">
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((field) => (
              <Field key={field} />
            ))}
          </div>
        </Card>

        <Card title="w-36">
          <div className="mt-6 space-y-5">
            <div className="space-y-2">
              <Line className="w-12" />
              <Bone className="h-11 w-full" />
              <div className="flex flex-wrap gap-2">
                {["w-20", "w-28", "w-24", "w-28", "w-24"].map((width, chip) => (
                  <Bone key={chip} className={cn("h-8", width)} />
                ))}
              </div>
              <Line size="xs" className="w-72 max-w-full" />
            </div>
            <div className="space-y-2">
              <Line className="w-36" />
              <Bone className="h-11 w-full" />
              <div className="flex gap-2">
                <Bone className="h-8 w-40" />
                <Bone className="h-8 w-40" />
              </div>
              <Line size="xs" className="w-80 max-w-full" />
            </div>
          </div>
        </Card>

        <div className="@container">
          <div className="grid gap-5 @[65rem]:grid-cols-2">
            <Card title="w-60 max-w-full">
              <div className="mt-6 space-y-5">
                {/* The choices wrap to two or three rows on a phone. */}
                {["h-24", "h-24", "h-16"].map((height, question) => (
                  <div key={question} className="space-y-2">
                    <Line className="w-28" />
                    <Bone className={cn("w-full rounded-3xl sm:h-12", height)} />
                  </div>
                ))}
              </div>
            </Card>
            <Card title="w-20">
              <Bone className="mt-6 h-36 w-full rounded-2xl" />
              <div className="mt-6 border-t border-border pt-6">
                <Line size="base" className="w-32" />
                <Line box="mt-1" className="w-72 max-w-full" />
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  <Bone className="h-11 w-full" />
                  <Bone className="h-11 w-full" />
                </div>
              </div>
            </Card>
          </div>
        </div>

        <Card title="w-16">
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            {[0, 1, 2, 3].map((field) => (
              <Field key={field} hint={false} />
            ))}
            <Bone className="h-11 w-full sm:col-span-2" />
          </div>
        </Card>

        <Card title="w-28">
          <div className="mt-6 space-y-5">
            <Field />
            <Bone className="h-11 w-full" />
          </div>
        </Card>

        <Card title="w-28">
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <Field />
            <Field />
          </div>
          <div className="mt-5 divide-y divide-border border-t border-border">
            {[0, 1].map((toggle) => (
              <div key={toggle} className="flex items-start justify-between gap-6 py-4">
                <div className="flex-1">
                  <Line size="base" className="w-48" />
                  <Line className="w-2/3" />
                </div>
                <Bone className="h-6 w-11 shrink-0" />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </Loading>
  );
}
