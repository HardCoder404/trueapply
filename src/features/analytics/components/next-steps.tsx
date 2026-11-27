import {
  ArrowRight,
  BadgeCheck,
  Compass,
  MailOpen,
  MessagesSquare,
  Send,
  Timer,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

type Step = { icon: LucideIcon; title: string; detail: string; href: string };

type Attempt = {
  challengeId: string;
  status: string;
  title: string;
  live: boolean;
  jobId: string;
  jobTitle: string;
  jobSlug: string;
  jobStatus: string;
};

// What is worth doing now, most pressing first: rounds left open, invitations,
// roles already scored but not applied to, then the profile itself.
export function seekerSteps({
  attempts,
  appliedJobIds,
  pendingInvites,
  completion,
  claims,
}: {
  attempts: Attempt[];
  appliedJobIds: string[];
  pendingInvites: number;
  completion: { percent: number; missing: string[] };
  claims: string[];
}) {
  const steps: Step[] = [];
  for (const attempt of attempts) {
    if (attempt.status === "defending") {
      steps.push({
        icon: MessagesSquare,
        title: "Finish your explain-your-code round",
        detail: attempt.title,
        href: `/challenges/${attempt.challengeId}`,
      });
    } else if (attempt.status === "started") {
      steps.push({
        icon: Timer,
        title: `Continue ${attempt.title}`,
        detail: `${attempt.jobTitle} · started, not submitted`,
        href: `/challenges/${attempt.challengeId}`,
      });
    }
  }
  if (pendingInvites) {
    steps.push({
      icon: MailOpen,
      title: `Answer ${pendingInvites} interview invitation${pendingInvites === 1 ? "" : "s"}`,
      detail: "Companies found you in the talent pool",
      href: "/seeker/invites",
    });
  }

  const scored = new Map<string, Attempt>();
  for (const attempt of attempts) {
    const open = attempt.status === "evaluated" && attempt.jobStatus === "open";
    if (open && !attempt.live && !appliedJobIds.includes(attempt.jobId))
      scored.set(attempt.jobId, attempt);
  }
  for (const attempt of scored.values()) {
    steps.push({
      icon: Send,
      title: `Apply to ${attempt.jobTitle}`,
      detail: "You already have a score for this role",
      href: `/jobs/${attempt.jobSlug}/apply`,
    });
  }

  if (completion.percent < 100) {
    steps.push({
      icon: UserRound,
      title: `Finish your profile, ${completion.percent}% done`,
      detail: `Missing: ${completion.missing.join(", ")}`,
      href: "/seeker/settings",
    });
  }
  if (claims.length) {
    steps.push({
      icon: BadgeCheck,
      title: `Get ${claims[0]} verified`,
      detail: "Still a claim on your profile",
      href: `/jobs?q=${encodeURIComponent(claims[0])}`,
    });
  }
  if (!steps.length) {
    steps.push({
      icon: Compass,
      title: "Browse open roles",
      detail: "You are caught up. See what is new.",
      href: "/jobs",
    });
  }
  return steps.slice(0, 4);
}

export function NextSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid grid-cols-[repeat(auto-fit,minmax(15rem,1fr))] gap-2 *:min-w-0">
      {steps.map(({ icon: Icon, title, detail, href }) => (
        <li key={`${href}-${title}`}>
          <Link
            href={href}
            className="group flex items-center gap-3 rounded-2xl border border-border p-3 transition-colors hover:border-ring hover:bg-accent/40"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
              <Icon className="size-[18px]" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold tracking-tight">{title}</span>
              <span className="block truncate text-sm text-muted-foreground">
                {detail}
              </span>
            </span>
            <ArrowRight
              aria-hidden
              className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </li>
      ))}
    </ol>
  );
}
