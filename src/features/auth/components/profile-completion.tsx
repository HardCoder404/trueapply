import Link from "next/link";

import { Badge } from "@/components/ui/badge";

import type { Completion } from "../profile-completion";

export function ProfileCompletion({
  completion,
  href = "/seeker/settings",
}: {
  completion: Completion;
  href?: string;
}) {
  const complete = completion.percent === 100;

  return (
    <section
      aria-labelledby="completion-heading"
      className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <Badge asChild className="h-7 px-3 font-semibold">
          <h2 id="completion-heading">Profile completion</h2>
        </Badge>
        <span className="text-2xl font-bold tracking-tight tabular-nums">
          {completion.percent}%
        </span>
      </div>

      <div
        role="progressbar"
        aria-valuenow={completion.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-labelledby="completion-heading"
        className="mt-5 h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-700"
          style={{ width: `${completion.percent}%` }}
        />
      </div>

      <p className="mt-4 text-sm text-muted-foreground">
        {complete
          ? "Everything is filled in. "
          : `Still missing: ${completion.missing.join(", ")}. `}
        <Link
          href={href}
          className="tap-target font-medium text-primary underline-offset-4 hover:underline"
        >
          {complete ? "Edit profile" : "Fill it in"}
        </Link>
      </p>
    </section>
  );
}
