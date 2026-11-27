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

type Step = {
  icon: LucideIcon;
  tone: string;
  title: string;
  detail: string;
  href: string;
};

// Icon disc colours, the same family the recruiter shortcuts use.
const blue = "from-[#9ab8ff] to-[#3d6dff]";
const violet = "from-[#d4a9ff] to-[#8b4dff]";
const orange = "from-[#ffd29a] to-[#ff9a3d]";
const green = "from-[#9af0c4] to-[#1fb56f]";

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
        tone: violet,
        title: "Finish your explain-your-code round",
        detail: attempt.title,
        href: `/challenges/${attempt.challengeId}`,
      });
    } else if (attempt.status === "started") {
      steps.push({
        icon: Timer,
        tone: orange,
        title: `Continue ${attempt.title}`,
        detail: `${attempt.jobTitle} · started, not submitted`,
        href: `/challenges/${attempt.challengeId}`,
      });
    }
  }
  if (pendingInvites) {
    steps.push({
      icon: MailOpen,
      tone: blue,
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
      tone: blue,
      title: `Apply to ${attempt.jobTitle}`,
      detail: "You already have a score for this role",
      href: `/jobs/${attempt.jobSlug}/apply`,
    });
  }

  if (completion.percent < 100) {
    steps.push({
      icon: UserRound,
      tone: violet,
      title: `Finish your profile, ${completion.percent}% done`,
      detail: `Missing: ${completion.missing.join(", ")}`,
      href: "/seeker/settings",
    });
  }
  if (claims.length) {
    steps.push({
      icon: BadgeCheck,
      tone: green,
      title: `Get ${claims[0]} verified`,
      detail: "Still a claim on your profile",
      href: `/jobs?q=${encodeURIComponent(claims[0])}`,
    });
  }
  if (!steps.length) {
    steps.push({
      icon: Compass,
      tone: blue,
      title: "Browse open roles",
      detail: "You are caught up. See what is new.",
      href: "/jobs",
    });
  }
  return steps.slice(0, 4);
}

export function NextSteps({ steps }: { steps: Step[] }) {
  return (
    <ol className="flex flex-wrap gap-3">
      {steps.map(({ icon: Icon, tone, title, detail, href }, index) => (
        <li key={`${href}-${title}`} className="min-w-0 flex-1 basis-64">
          <Link
            href={href}
            className="group gradient-ring flex h-full items-center gap-4 rounded-2xl bg-card p-4 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft"
          >
            <span
              className={`grid size-12 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)] ${tone}`}
            >
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[11px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                {index === 0 ? "Do this first" : `Step ${index + 1}`}
              </span>
              <span className="mt-0.5 block truncate font-bold tracking-tight">
                {title}
              </span>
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
