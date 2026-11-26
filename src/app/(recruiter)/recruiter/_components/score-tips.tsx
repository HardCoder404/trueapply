import { Eyebrow } from "@/components/layout/page-header";

// Mirrors the signals in features/jobs/reality-score.ts so recruiters know what
// to fix before they publish.
const signals = [
  {
    label: "Description is specific",
    max: 20,
    tip: "Name the team, the stack and what the first months look like. Boilerplate scores low.",
  },
  {
    label: "Salary range disclosed",
    max: 20,
    tip: "Keep the top of the range within twice the bottom.",
  },
  {
    label: "Company responds to applicants",
    max: 20,
    tip: "Answer within a week. Your reply rate feeds every future posting.",
  },
  {
    label: "Verified company domain",
    max: 15,
    tip: "Earned by signing up with a company email.",
  },
  {
    label: "Has hired through TrueApply",
    max: 15,
    tip: "Unlocks after your first completed hire.",
  },
  {
    label: "Realistic deadline",
    max: 10,
    tip: "Between one week and two months.",
  },
];

export function ScoreTips() {
  return (
    <aside className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
      <Eyebrow as="h2">What moves the score</Eyebrow>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Every posting is scored out of 100 and the breakdown is public.
      </p>
      <ol className="mt-5 divide-y divide-border">
        {signals.map((signal) => (
          <li key={signal.label} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <span className="mt-0.5 grid h-6 min-w-9 shrink-0 place-items-center rounded-full bg-accent px-2 text-xs font-semibold text-accent-foreground tabular-nums">
              {signal.max}
            </span>
            <span className="min-w-0 text-sm">
              <span className="block font-medium">{signal.label}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                {signal.tip}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
