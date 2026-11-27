import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Compass,
  FilePlus2,
  MailOpen,
  MessagesSquare,
  Reply,
  Rocket,
  Send,
  Share2,
  Timer,
  UserRound,
  Users,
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

type Role = {
  id: string;
  title: string;
  status: string;
  applicants: number;
  waiting: number;
  invites: number;
};

// The recruiter's version, most pressing first: applicants still waiting for a
// first response, drafts never published, open roles nobody has reached yet,
// then the company profile.
export function recruiterSteps({
  roles,
  completion,
}: {
  roles: Role[];
  completion: { percent: number; missing: string[] };
}) {
  const steps: Step[] = [];
  const plural = (count: number, word: string) =>
    `${count} ${word}${count === 1 ? "" : "s"}`;

  for (const role of roles) {
    if (role.waiting) {
      steps.push({
        icon: Reply,
        tone: orange,
        title: `Answer ${plural(role.waiting, "applicant")}`,
        detail: `${role.title} · waiting for a first response`,
        href: `/recruiter/jobs/${role.id}/applicants`,
      });
    }
  }
  if (!roles.length) {
    steps.push({
      icon: FilePlus2,
      tone: blue,
      title: "Post your first role",
      detail: "It is scored for realness before it goes live",
      href: "/recruiter/jobs/new",
    });
  }
  for (const role of roles) {
    if (role.status === "draft") {
      steps.push({
        icon: Rocket,
        tone: violet,
        title: `Publish ${role.title}`,
        detail: "Still a draft, candidates cannot see it",
        href: `/recruiter/jobs/${role.id}`,
      });
    }
  }
  for (const role of roles) {
    if (role.status !== "open" || role.applicants) continue;
    steps.push(
      role.invites
        ? {
            icon: Share2,
            tone: green,
            title: `Share ${role.title}`,
            detail: "No applicants yet · open the role for its public link",
            href: `/recruiter/jobs/${role.id}`,
          }
        : {
            icon: Users,
            tone: blue,
            title: `Invite talent to ${role.title}`,
            detail: "No applicants yet · see who already proved the skills",
            href: `/recruiter/jobs/${role.id}/matches`,
          },
    );
  }
  if (completion.percent < 100) {
    steps.push({
      icon: Building2,
      tone: violet,
      title: `Finish your company profile, ${completion.percent}% done`,
      detail: `Missing: ${completion.missing.join(", ")}`,
      href: "/recruiter/settings",
    });
  }
  if (!steps.length) {
    steps.push({
      icon: Compass,
      tone: blue,
      title: "Browse the talent pool",
      detail: "You are caught up. See who proved their skills this week.",
      href: "/recruiter/talent",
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
