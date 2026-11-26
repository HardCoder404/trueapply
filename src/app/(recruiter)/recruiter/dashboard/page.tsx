import { BadgeCheck, Briefcase, ChartColumn, FilePlus2, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { countWaitingApplicants } from "@/features/applications/queries";
import { ProfileCompletion } from "@/features/auth/components/profile-completion";
import { recruiterCompletion } from "@/features/auth/profile-completion";
import { requireRole } from "@/features/auth/queries";
import { CompanyMark } from "@/features/jobs/components/company-mark";

import { Eyebrow } from "@/components/layout/page-header";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

const shortcuts = [
  {
    href: "/recruiter/jobs/new",
    title: "Post a role",
    hint: "Scored before it goes live",
    icon: FilePlus2,
    tone: "from-[#9ab8ff] to-[#3d6dff]",
  },
  {
    href: "/recruiter/jobs",
    title: "Manage roles",
    hint: "Applicants, briefs and scores",
    icon: Briefcase,
    tone: "from-[#d4a9ff] to-[#8b4dff]",
  },
  {
    href: "/recruiter/talent",
    title: "Browse talent",
    hint: "People who proved their skills",
    icon: Users,
    tone: "from-[#ffd29a] to-[#ff9a3d]",
  },
  {
    href: "/recruiter/analytics",
    title: "Analytics",
    hint: "Response time and conversion",
    icon: ChartColumn,
    tone: "from-[#9af0c4] to-[#1fb56f]",
  },
];

async function RecruiterDashboard() {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  const completion = recruiterCompletion(company);
  const waiting = company ? await countWaitingApplicants(company.id) : 0;
  const name = company?.name ?? account.name;

  return (
    <div className="space-y-10">
      <div className="max-w-3xl">
        <Eyebrow as="p">Overview</Eyebrow>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Welcome back, <span className="text-gradient-hero">{name}</span>
        </h1>
        <p className="mt-3 text-[15px] text-muted-foreground sm:text-base">
          Signed in as {account.name}.
        </p>
        {waiting > 0 && (
          <Link
            href="/recruiter/jobs"
            className="mt-5 inline-flex min-h-11 items-center highlight-pill px-5 text-sm font-semibold transition-transform hover:-translate-y-0.5"
          >
            {waiting} applicant{waiting === 1 ? "" : "s"} waiting for a first response →
          </Link>
        )}
      </div>

      <nav aria-label="Shortcuts">
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shortcuts.map(({ href, title, hint, icon: Icon, tone }) => (
            <li key={href}>
              <Link
                href={href}
                className="gradient-ring flex h-full items-center gap-4 rounded-2xl bg-card p-4 transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-soft"
              >
                <span
                  className={`grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)] ${tone}`}
                >
                  <Icon className="size-6" strokeWidth={1.75} />
                </span>
                <span className="min-w-0">
                  <span className="block font-bold">{title}</span>
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {hint}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-[1fr_1.4fr]">
        <ProfileCompletion completion={completion} />

        <section
          aria-labelledby="company-heading"
          className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6"
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <CompanyMark name={name} />
            <div className="min-w-0 flex-1 basis-40">
              <h2
                id="company-heading"
                className="truncate text-lg font-bold tracking-tight"
              >
                {name}
              </h2>
              <p className="truncate text-sm text-muted-foreground">
                {company?.domain ?? "No domain on file"}
              </p>
            </div>
            {company?.verified ? (
              <Badge variant="success" className="h-7 px-3">
                <BadgeCheck />
                Verified domain
              </Badge>
            ) : (
              <Badge variant="outline" className="h-7 px-3">
                Unverified
              </Badge>
            )}
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-border pt-5 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Size</dt>
              <dd className="mt-1 font-semibold">
                {company?.size ? `${company.size} people` : "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">Industry</dt>
              <dd className="mt-1 font-semibold">{company?.industry ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-muted-foreground">
                Awaiting your reply
              </dt>
              <dd className="mt-1 font-semibold tabular-nums">
                {waiting} applicant{waiting === 1 ? "" : "s"}
              </dd>
            </div>
          </dl>

          {!company?.verified && (
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
              Sign up with an email on your company domain to earn the verified mark. It
              adds 15 points to every Reality Score.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

export default function RecruiterDashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <RecruiterDashboard />
    </Suspense>
  );
}
