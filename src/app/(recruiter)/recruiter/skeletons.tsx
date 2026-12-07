import { Bone, Line, Loading } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// What each recruiter page shows while its data loads. Every outline uses the
// page's own containers, so the content lands exactly where the grey was.

const card = "rounded-3xl border border-border bg-card shadow-soft";

// The small purple pill above headings and on panels.
function Eyebrow({ className }: { className?: string }) {
  return <Bone className={cn("h-7 w-24", className)} />;
}

function Panel({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn(card, "flex min-w-0 flex-col p-5 sm:p-6", className)}>
      <Eyebrow />
      <div className="mt-5 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

// Back link, pill, heading, two lines under it, and an optional action on the
// right: the top of every page about one role.
function RoleHeader({ action }: { action?: string }) {
  return (
    <>
      <div className="flex h-11 items-center gap-1.5 pl-1">
        <Bone className="size-8" />
        <Line className="w-40" />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
        <div className="w-full max-w-2xl min-w-0">
          <Eyebrow />
          <Line size="3xl" box="mt-4 sm:h-10" className="w-4/5" />
          <div className="mt-3">
            <Line size="base" box="sm:h-[1.625rem]" className="w-full" />
            <Line size="base" box="sm:h-[1.625rem]" className="w-1/2" />
          </div>
        </div>
        {action && <Bone className={cn("h-11", action)} />}
      </div>
    </>
  );
}

function Field({ label = "w-28", tall = false }: { label?: string; tall?: boolean }) {
  return (
    <div className="space-y-2">
      <Line className={label} />
      <Bone className={tall ? "h-20 rounded-3xl" : "h-11"} />
    </div>
  );
}

// A ChoiceGroup. Options with a hint under the label stand taller.
function Choices({
  count,
  columns = "grid-cols-2 sm:grid-cols-3",
  hinted = false,
}: {
  count: number;
  columns?: string;
  hinted?: boolean;
}) {
  return (
    <div>
      <Line className="w-24" />
      <div className={cn("mt-2 grid gap-2", columns)}>
        {Array.from({ length: count }, (_, choice) => (
          <Bone
            key={choice}
            className={cn("rounded-2xl", hinted ? "h-[3.25rem]" : "h-11")}
          />
        ))}
      </div>
    </div>
  );
}

// ---------- Overview ----------

export function RecruiterOverviewSkeleton() {
  return (
    <Loading className="space-y-8">
      <div
        className={cn(
          card,
          "grid gap-8 p-6 *:min-w-0 sm:p-8 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10",
        )}
      >
        <div>
          <div className="flex items-center gap-4">
            <Bone className="size-16 shrink-0 sm:size-20" />
            <div className="min-w-0 flex-1">
              <Line className="w-28" />
              <Line size="3xl" box="sm:h-10" className="w-64 max-w-full" />
            </div>
          </div>
          <Line size="lg" box="mt-5" className="w-56" />
          <div className="mt-4 flex flex-wrap gap-2">
            {["w-36", "w-24", "w-28", "w-32"].map((width) => (
              <Bone key={width} className={cn("h-7", width)} />
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Bone className="h-11 w-28" />
            <Bone className="h-11 w-32" />
            <Bone className="h-11 w-32" />
          </div>
        </div>
        <div className="rounded-2xl border border-border p-5 sm:p-6">
          <Bone className="h-7 w-36" />
          <Line size="xl" box="mt-4" className="w-3/4" />
          <div className="mt-1">
            <Line className="w-full" />
            <Line className="w-1/2" />
          </div>
          <div className="mt-5">
            <Line className="w-full" />
            <Bone className="mt-2 h-2" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Bone className="h-9 w-64 max-w-full" />
            <Bone className="h-9 w-60 max-w-full" />
            <Bone className="h-9 w-56 max-w-full" />
          </div>
        </div>
      </div>

      <Panel>
        <ol className="flex flex-wrap gap-3">
          {[0, 1, 2, 3].map((step) => (
            <li
              key={step}
              className="flex min-w-0 flex-1 basis-56 gap-4 rounded-2xl border border-border p-5 max-sm:items-center sm:flex-col sm:gap-5"
            >
              <Bone className="size-12 shrink-0" />
              <div className="min-w-0 flex-1">
                <Line size="xs" className="w-20" />
                <Line size="base" box="mt-1" className="w-36" />
                <Line box="mt-1" className="w-full" />
                <Line className="w-2/3" />
              </div>
            </li>
          ))}
        </ol>
      </Panel>

      <StatBandSkeleton />

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-[1.55fr_1fr]">
        <Panel>
          <Line className="w-64" />
          <Bone className="mt-5 h-64 rounded-2xl" />
          <Line size="xs" box="mt-4" className="w-3/4" />
        </Panel>
        <Panel>
          <div className="flex flex-1 flex-col items-center justify-center gap-6 sm:flex-row">
            <Bone className="size-40 shrink-0" />
            <ul className="w-full max-w-72 space-y-3">
              {Array.from({ length: 6 }, (_, row) => (
                <li key={row}>
                  <Line size="sm" box="h-5" className="w-full" />
                </li>
              ))}
            </ul>
          </div>
          <Line size="xs" box="mt-4" className="w-2/3" />
        </Panel>
      </div>

      <Panel>
        <Bone className="hidden h-10 rounded-xl lg:block" />
        <ul className="divide-y divide-border">
          {Array.from({ length: 6 }, (_, row) => (
            <li key={row} className="flex items-center gap-6 py-3.5 lg:px-3">
              <Line size="base" className="w-56" />
              <div className="ml-auto hidden flex-1 justify-end gap-6 lg:flex">
                <Bone className="h-2 w-60 self-center" />
              </div>
              <Line size="lg" className="w-8 lg:hidden" box="ml-auto lg:ml-0" />
            </li>
          ))}
        </ul>
      </Panel>

      <Panel>
        <div className="grid gap-8 *:min-w-0 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-10">
          <Bone className="h-48 rounded-2xl" />
          <div className="space-y-6">
            {[0, 1].map((bar) => (
              <div key={bar} className="border-border pt-5 first:pt-0 [&+&]:border-t">
                <Line className="w-40" box="mb-3" />
                <Bone className="h-2.5" />
                <Line box="mt-3" className="w-56" />
              </div>
            ))}
          </div>
        </div>
        <Line size="xs" box="mt-4" className="w-3/4" />
      </Panel>
    </Loading>
  );
}

// The four headline numbers split by hairlines, as StatBand draws them.
function StatBandSkeleton() {
  return (
    <div className={cn(card, "grid grid-cols-2 overflow-hidden lg:grid-cols-4")}>
      {[0, 1, 2, 3].map((stat) => (
        <div
          key={stat}
          className="min-w-0 border-border p-5 even:border-l sm:p-6 lg:[&:not(:first-child)]:border-l [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0"
        >
          <Line className="w-24" />
          <Line size="3xl" box="mt-2" className="w-14" />
          <Line box="mt-1" className="w-4/5" />
        </div>
      ))}
    </div>
  );
}

// ---------- Roles ----------

export function CompanyJobsSkeleton() {
  return (
    <Loading className="space-y-5">
      <Line className="w-48" />
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, job) => (
          <li key={job} className={cn(card, "flex flex-col p-5 sm:p-6")}>
            <div className="flex justify-between gap-2">
              <Bone className="h-7 w-16" />
              <Bone className="h-7 w-28" />
            </div>
            <Line size="lg" box="mt-4" className="w-3/4" />
            <div className="mt-3 space-y-1.5">
              <Line className="w-40" />
              <Line className="w-48" />
              <Line className="w-36" />
            </div>
            <div className="mt-auto flex gap-1.5 pt-5">
              <Bone className="h-6 w-24" />
              <Bone className="h-6 w-20" />
              <Bone className="h-6 w-28" />
            </div>
          </li>
        ))}
      </ul>
    </Loading>
  );
}

export function ManageJobSkeleton() {
  return (
    <Loading className="space-y-8">
      <div className="flex h-11 items-center gap-1.5 pl-1">
        <Bone className="size-8" />
        <Line className="w-20" />
      </div>
      <div className="max-w-3xl">
        <div className="flex gap-2">
          <Bone className="h-7 w-16" />
          <Bone className="h-7 w-28" />
        </div>
        <Line size="3xl" box="mt-4 sm:h-10" className="w-96 max-w-full" />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          <Line size="base" className="w-40" />
          <Line size="base" className="w-40" />
          <Line size="base" className="w-40" />
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        {["w-36", "w-32", "w-20", "w-40", "w-28"].map((width) => (
          <Bone key={width} className={cn("h-11", width)} />
        ))}
      </div>
      <div className="grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-8">
          <div>
            <Eyebrow />
            <div className={cn(card, "mt-4 space-y-6 p-5 sm:p-6")}>
              {["w-3/4", "w-2/3", "w-1/2"].map((last) => (
                <div key={last}>
                  <Line size="base" box="h-[1.6rem]" className="w-full" />
                  <Line size="base" box="h-[1.6rem]" className={last} />
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between gap-3">
              <Eyebrow className="w-36" />
              <Bone className="h-9 w-32" />
            </div>
            <ol className={cn(card, "mt-4 divide-y divide-border")}>
              {[0, 1].map((challenge) => (
                <li key={challenge} className="flex gap-4 p-5 sm:p-6">
                  <Bone className="size-9 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <Line size="base" className="w-56" />
                    <div className="mt-1">
                      <Line box="h-[1.4rem]" className="w-full" />
                      <Line box="h-[1.4rem]" className="w-3/4" />
                    </div>
                    <div className="mt-3 flex gap-1.5">
                      <Bone className="h-6 w-16" />
                      <Bone className="h-6 w-16" />
                      <Bone className="h-6 w-20" />
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <div className={cn(card, "p-5 sm:p-6")}>
            <div className="flex items-end justify-between gap-4">
              <Eyebrow className="w-28" />
              <Line size="4xl" className="w-24" />
            </div>
            <ul className="mt-5 divide-y divide-border">
              {Array.from({ length: 6 }, (_, signal) => (
                <li key={signal} className="py-4 first:pt-0 last:pb-0">
                  <Line className="w-full" />
                  <Bone className="mt-2 h-1.5" />
                  <Line size="xs" box="mt-2" className="w-2/3" />
                </li>
              ))}
            </ul>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[0, 1].map((count) => (
              <div key={count} className={cn(card, "p-5")}>
                <Line size="xs" className="w-20" />
                <Line size="3xl" box="mt-2" className="w-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Loading>
  );
}

// ---------- One role's people ----------

export function ApplicantsSkeleton() {
  return (
    <Loading className="space-y-8">
      <RoleHeader action="w-64" />
      <div className="space-y-4">
        <div
          className={cn(
            card,
            "grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-[auto_1fr_auto_auto_auto]",
          )}
        >
          <Bone className="h-11 lg:w-32" />
          <Bone className="h-11" />
          <Bone className="h-11 lg:w-44" />
          <Bone className="h-11 lg:w-36" />
          <Bone className="h-11 lg:w-24" />
        </div>
        <div className={cn(card, "grid gap-2 p-2 sm:grid-cols-[auto_1fr_auto]")}>
          <Bone className="h-11 sm:w-44" />
          <Bone className="h-11" />
          <Bone className="h-11 sm:w-36" />
        </div>
      </div>
      <ul className="space-y-4">
        {[0, 1].map((applicant) => (
          <li key={applicant} className={cn(card, "overflow-hidden")}>
            <div className="flex flex-wrap items-start gap-4 p-5 sm:p-6">
              <Bone className="size-11 shrink-0" />
              <Bone className="hidden size-11 shrink-0 sm:block" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3">
                  <Line size="lg" className="w-36" />
                  <Bone className="h-7 w-20" />
                </div>
                <Line box="mt-1" className="w-full max-w-xl" />
                <div className="mt-3 flex gap-1.5">
                  <Bone className="h-6 w-16" />
                  <Bone className="h-6 w-20" />
                  <Bone className="h-6 w-16" />
                </div>
                <Bone className="mt-4 h-11 rounded-2xl" />
                <Line box="mt-3" className="w-56" />
                <Line size="xs" box="mt-3" className="w-28" />
              </div>
              <div className="order-last flex basis-full items-center justify-between gap-4 border-t border-border pt-4 sm:order-none sm:basis-auto sm:flex-col sm:items-end sm:border-0 sm:pt-0">
                <Bone className="h-20 w-24 rounded-2xl" />
                <Line className="w-28" />
              </div>
            </div>
            <div className="grid gap-3 border-t border-border p-5 sm:grid-cols-[auto_1fr_auto] sm:p-6">
              <Bone className="h-11 sm:w-36" />
              <Bone className="h-20 rounded-3xl" />
              <Bone className="h-11 sm:w-24" />
            </div>
          </li>
        ))}
      </ul>
    </Loading>
  );
}

export function SubmissionsSkeleton() {
  return (
    <Loading className="space-y-8">
      <RoleHeader />
      <ul className="space-y-5">
        {[3, 2].map((attempts, person) => (
          <li key={person} className={cn(card, "overflow-hidden")}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-5 sm:p-6">
              <div className="flex min-w-0 items-center gap-3">
                <Bone className="size-11 shrink-0" />
                <div>
                  <Line size="base" className="w-32" />
                  <Line className="w-48" />
                  <Line box="mt-1" className="w-40" />
                </div>
              </div>
              <div className="flex gap-2">
                <Bone className="h-7 w-24" />
                <Bone className="h-9 w-36" />
              </div>
            </div>
            <ul className="divide-y divide-border">
              {Array.from({ length: attempts }, (_, attempt) => (
                <li
                  key={attempt}
                  className="flex items-center justify-between gap-3 p-5 sm:px-6"
                >
                  <div>
                    <Line size="base" className="w-56" />
                    <Line className="w-36" />
                  </div>
                  <Line size="lg" className="w-20" />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </Loading>
  );
}

export function MatchesSkeleton() {
  return (
    <Loading className="space-y-8">
      <RoleHeader action="w-44" />
      <ol className="space-y-4">
        {[0, 1].map((match) => (
          <li key={match} className={cn(card, "p-5 sm:p-6")}>
            <div className="flex flex-wrap items-start gap-4">
              <Bone className="size-10 shrink-0" />
              <div className="min-w-0 flex-1 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Line size="lg" className="w-40" />
                    <Line className="w-64 max-w-full" />
                  </div>
                  <Line size="3xl" className="w-20" />
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Bone className="h-14 rounded-2xl" />
                  <Bone className="h-14 rounded-2xl" />
                  <Bone className="h-14 rounded-2xl" />
                </div>
                <Bone className="h-12 rounded-2xl" />
                <div className="flex gap-1.5">
                  <Bone className="h-7 w-20" />
                  <Bone className="h-7 w-24" />
                  <Bone className="h-7 w-20" />
                </div>
              </div>
              <Bone className="h-11 basis-full sm:w-40 sm:basis-auto" />
            </div>
          </li>
        ))}
      </ol>
    </Loading>
  );
}

export function NewBriefSkeleton() {
  return (
    <Loading className="space-y-8">
      <RoleHeader />
      <div className={cn(card, "space-y-6 p-5 sm:p-8")}>
        <Field label="w-10" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="w-20" />
          <Field label="w-32" />
        </div>
        <Choices count={5} />
        <Choices count={3} columns="grid-cols-3" />
        <div className="space-y-2">
          <Field label="w-20" />
          <Line size="xs" className="w-72 max-w-full" />
        </div>
        <Field label="w-24" tall />
        <Field label="w-24" tall />
        <Field label="w-16" tall />
        <div className="border-t border-border pt-6">
          <Bone className="h-11 w-44" />
        </div>
      </div>
    </Loading>
  );
}

// ---------- Talent ----------

export function TalentSkeleton() {
  return (
    <Loading className="space-y-6">
      <div
        className={cn(
          card,
          "grid gap-3 p-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_auto_1fr_1fr_auto]",
        )}
      >
        <Bone className="h-11" />
        <Bone className="h-11" />
        <Bone className="h-11 lg:w-32" />
        <Bone className="h-11" />
        <Bone className="h-11" />
        <Bone className="h-11 lg:w-24" />
      </div>
      <ul className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((candidate) => (
          <li
            key={candidate}
            className="flex flex-col gap-4 rounded-3xl border border-border bg-card p-5 sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Bone className="size-11 shrink-0" />
                <div className="min-w-0 flex-1">
                  <Line size="base" className="w-32" />
                  <Line box="mt-0.5" className="w-4/5" />
                </div>
              </div>
              <div className="flex flex-col items-end">
                <Line size="2xl" className="w-10" />
                <Line size="xs" className="w-16" />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {["w-16", "w-20", "w-24", "w-20", "w-24", "w-16"].map((width, skill) => (
                <Bone key={skill} className={cn("h-6", width)} />
              ))}
            </div>
            <Bone className="h-6 w-36" />
          </li>
        ))}
      </ul>
    </Loading>
  );
}

export function CandidateSkeleton() {
  return (
    <Loading className="space-y-8">
      <div className="flex h-11 items-center gap-1.5 pl-1">
        <Bone className="size-8" />
        <Line className="w-24" />
      </div>
      <div className="grid gap-8 lg:grid-cols-[1fr_1.2fr] lg:items-start">
        <div className="min-w-0 space-y-8">
          <div>
            <Eyebrow className="w-36" />
            <Line size="3xl" box="mt-4 sm:h-10" className="w-64" />
            <Line size="base" box="mt-2" className="w-40" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[0, 1].map((stat) => (
              <div key={stat} className="rounded-3xl border border-border bg-card p-5">
                <Line size="xs" className="w-28" />
                <Line size="3xl" box="mt-2" className="w-12" />
              </div>
            ))}
            <div className={cn(card, "col-span-2 p-5")}>
              <Line size="xs" className="w-14" />
              <Line size="base" box="mt-1" className="w-72 max-w-full" />
            </div>
          </div>
          <div>
            <Eyebrow className="w-16" />
            <div className="mt-4 flex flex-wrap gap-2">
              {["w-20", "w-24", "w-28", "w-24", "w-32", "w-20"].map((width, skill) => (
                <Bone key={skill} className={cn("h-7", width)} />
              ))}
            </div>
            <Line size="xs" box="mt-3" className="w-full" />
            <Line size="xs" className="w-1/3" />
          </div>
        </div>
        <div className={cn(card, "min-w-0 p-5 sm:p-6")}>
          <Eyebrow className="w-14" />
          <Line size="xl" box="mt-3" className="w-48" />
          <Line box="mt-1" className="w-80 max-w-full" />
          <div className="mt-6 space-y-6">
            <Field label="w-10" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="w-32" />
              <Field label="w-24" />
            </div>
            <div className="space-y-2">
              <Field label="w-36" tall />
              <Line size="xs" className="w-3/4" />
            </div>
            <Bone className="h-11 w-52" />
          </div>
        </div>
      </div>
    </Loading>
  );
}

// ---------- Invites ----------

export function RecruiterInvitesSkeleton() {
  return (
    <Loading>
      <ul className="space-y-4">
        {[0, 1].map((invite) => (
          <li key={invite} className={cn(card, "overflow-hidden")}>
            <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
              <div className="flex min-w-0 items-center gap-3">
                <Bone className="size-11 shrink-0" />
                <div>
                  <Line size="base" className="w-32" />
                  <Line box="mt-0.5" className="w-80 max-w-full" />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Line size="xs" className="w-20" />
                <Bone className="h-7 w-20" />
              </div>
            </div>
            <div className="border-t border-border p-5 sm:px-6">
              <Line className="w-96 max-w-full" />
            </div>
          </li>
        ))}
      </ul>
    </Loading>
  );
}

// ---------- Analytics ----------

export function StatCardSkeleton() {
  return (
    <div className={cn(card, "p-5")}>
      <Line className="w-32" />
      <Line size="3xl" box="mt-2" className="w-16" />
      <Line box="mt-1" className="w-4/5" />
    </div>
  );
}

// A BarList: label and number over a bar, one row per item.
export function BarListSkeleton({ rows }: { rows: number }) {
  return (
    <ol className="space-y-3.5">
      {Array.from({ length: rows }, (_, row) => (
        <li key={row}>
          <Line className="w-full" />
          <Bone className="mt-2 h-2" />
        </li>
      ))}
    </ol>
  );
}

export function AnalyticsSkeleton() {
  return (
    <Loading className="space-y-10">
      <div>
        <Eyebrow className="w-28" />
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((stat) => (
            <StatCardSkeleton key={stat} />
          ))}
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr] lg:items-start">
        <div className={cn(card, "p-5 sm:p-6")}>
          <Eyebrow className="w-36" />
          <div className="mt-5">
            <BarListSkeleton rows={5} />
          </div>
          <Line size="xs" box="mt-4" className="w-4/5" />
        </div>
        <div className={cn(card, "min-w-0 overflow-hidden")}>
          <div className="border-b border-border p-5 sm:p-6">
            <Eyebrow className="w-20" />
          </div>
          <div className="border-b border-border px-5 py-3">
            <Line size="xs" className="w-full" />
          </div>
          <ul className="divide-y divide-border">
            {Array.from({ length: 8 }, (_, row) => (
              <li key={row} className="flex items-center gap-6 px-5 py-3">
                <div className="w-40 shrink-0">
                  <Line className="w-full" />
                  <Bone className="mt-1.5 h-6 w-14" />
                </div>
                <Line className="w-full" />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Loading>
  );
}

// ---------- Settings ----------

// Sits inside the settings card, which the page draws itself.
export function RecruiterSettingsSkeleton() {
  const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7";
  return (
    <Loading className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={cn(card, "space-y-5")}>
          <Line size="lg" className="w-12" />
          <Field label="w-20" />
          <div className="space-y-2">
            <Field label="w-28" />
            <Line size="xs" className="w-64 max-w-full" />
          </div>
          <Bone className="h-11 w-36" />
        </div>
        <div className="rounded-3xl bg-ink p-6 sm:p-7">
          <Line size="lg" className="w-24 opacity-30" />
          <Line box="mt-4" className="w-20 opacity-30" />
          <Line size="lg" className="w-56 opacity-30" />
          <Bone className="mt-2 h-6 w-32 opacity-30" />
          <Line box="mt-5" className="w-full opacity-30" />
          <Line className="w-2/3 opacity-30" />
          <div className="mt-6 flex gap-3">
            <Bone className="h-11 w-40 opacity-30" />
            <Bone className="h-11 w-28 opacity-30" />
          </div>
        </div>
      </div>
      <div className={card}>
        <div className="flex items-center gap-3">
          <Bone className="size-11 rounded-xl" />
          <div className="flex-1">
            <Line size="lg" className="w-56" />
            <Line className="w-72 max-w-full" />
          </div>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Bone className="h-[4.25rem] rounded-2xl" />
          <Bone className="h-[4.25rem] rounded-2xl" />
        </div>
        <Bone className="mt-5 h-20 rounded-2xl" />
      </div>
    </Loading>
  );
}
