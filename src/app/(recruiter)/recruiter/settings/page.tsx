import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { RecruiterSettingsSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { PageHeader } from "@/components/layout/page-header";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { accountEmail } from "@/features/auth/account-email";
import { requireRole } from "@/features/auth/queries";
import { CompanyLogo } from "@/features/companies/components/company-logo";
import { RecruiterAccountForm } from "@/features/companies/components/recruiter-account-form";
import { AccountCard } from "@/features/settings/components/account-card";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

const card = "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

async function Settings() {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  const [{ email, emailVerified }, team] = await Promise.all([
    accountEmail(account),
    company
      ? getDb()
          .select({ id: users.id, name: users.name, jobTitle: users.jobTitle })
          .from(users)
          .where(eq(users.companyId, company.id))
          .orderBy(users.createdAt)
      : [],
  ]);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <section aria-labelledby="you-heading" className={`${card} flex flex-col`}>
          <h2 id="you-heading" className="mb-5 text-lg font-bold tracking-tight">
            You
          </h2>
          <RecruiterAccountForm name={account.name} jobTitle={account.jobTitle} />
        </section>
        <AccountCard email={email} emailVerified={emailVerified} />
      </div>

      {company && (
        <section aria-labelledby="team-heading" className={card}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <CompanyLogo company={company} className="size-11 rounded-xl" />
              <div className="min-w-0">
                <h2 id="team-heading" className="text-lg font-bold tracking-tight">
                  {company.name} hiring team
                </h2>
                <p className="text-sm text-muted-foreground">
                  Everyone here sees the same roles, applicants and invites.
                </p>
              </div>
            </div>
            <Link
              href="/recruiter/company/edit"
              className="tap-target text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              Edit company page
            </Link>
          </div>

          <ul className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {team.map((member) => (
              <li
                key={member.id}
                className="flex items-center gap-3 rounded-2xl bg-secondary/70 p-3.5 only:col-span-full"
              >
                <span
                  aria-hidden
                  className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-sm font-semibold"
                >
                  {initials(member.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {member.name}
                    {member.id === account.id && (
                      <span className="font-normal text-muted-foreground"> · you</span>
                    )}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {member.jobTitle ?? "Recruiter"}
                  </p>
                </div>
                {member.id === company.userId && (
                  <span className="shrink-0 rounded-full bg-card px-2.5 py-1 text-xs font-medium">
                    Created the page
                  </span>
                )}
              </li>
            ))}
          </ul>

          <p className="mt-5 rounded-2xl border border-dashed border-border p-4 text-sm leading-relaxed text-muted-foreground">
            {company.domain
              ? `To add a colleague, ask them to sign up with their @${company.domain} email and pick ${company.name} when asked for the company. They join this team straight away. Someone on another domain cannot join, so nobody outside the company sees your applicants.`
              : "Colleagues join when they sign up with an email on the company's domain."}
          </p>
        </section>
      )}
    </div>
  );
}

export default function RecruiterSettingsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Settings"
        title={
          <>
            You and your <span className="text-gradient-hero">team</span>.
          </>
        }
        description="Your name and role, your sign-in, and who else hires with you. The company itself is edited on its own page."
      />
      <Suspense fallback={<RecruiterSettingsSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}
