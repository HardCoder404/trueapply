import { auth } from "@clerk/nextjs/server";
import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ApplyForm } from "@/features/applications/components/apply-form";
import { ApplySkeleton } from "@/features/applications/components/apply-skeleton";
import { StageBadge } from "@/features/applications/components/stage-badge";
import { getApplication, jobSkillScore } from "@/features/applications/queries";
import { getCurrentUser } from "@/features/auth/queries";
import { getOpenJobBySlug } from "@/features/jobs/queries";

export const metadata: Metadata = {
  title: "Apply",
  robots: { index: false },
};

type ApplyPageProps = PageProps<"/jobs/[slug]/apply">;

const card = "mt-8 rounded-3xl bg-card p-5 shadow-soft sm:p-6";

async function Apply({ params }: Pick<ApplyPageProps, "params">) {
  await connection();
  const { slug } = await params;
  const job = await getOpenJobBySlug(slug);
  if (!job) notFound();

  const { isAuthenticated, redirectToSignIn } = await auth();
  if (!isAuthenticated) return redirectToSignIn({ returnBackUrl: `/jobs/${slug}/apply` });
  const account = await getCurrentUser();
  if (!account) redirect("/onboarding");
  if (account.role !== "seeker") {
    return (
      <p className="rounded-3xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">
        Only job seekers can apply.
      </p>
    );
  }

  const [existing, { score, challenges, required, remaining, complete }] =
    await Promise.all([
      getApplication(job.id, account.id),
      jobSkillScore(job.id, account.id),
    ]);

  return (
    <div className="mx-auto w-full max-w-2xl">
      <Link
        href={`/jobs/${job.slug}`}
        className="inline-flex min-h-11 items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" />
        {job.title}
      </Link>

      <div className="mt-4">
        <Badge className="h-auto min-h-7 px-3 py-1 font-semibold whitespace-normal">
          {job.company.name} · {job.title}
        </Badge>
      </div>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        {existing ? (
          <>
            You have <span className="text-gradient-hero">applied</span>.
          </>
        ) : (
          <>
            Apply with your <span className="text-gradient-hero">score</span>.
          </>
        )}
      </h1>

      {existing ? (
        <div className={`border border-border ${card}`}>
          <div className="flex flex-wrap items-center gap-2">
            <StageBadge stage={existing.status} />
            <Badge variant="secondary" className="tabular-nums">
              Skill score {existing.skillScore ?? "—"}
            </Badge>
          </div>
          <Button asChild variant="outline" className="mt-6 h-11 px-5 text-sm">
            <Link href="/seeker/applications">Track this application</Link>
          </Button>
        </div>
      ) : !complete ? (
        <div className={`gradient-ring ${card}`}>
          <p className="text-lg font-bold tracking-tight">
            {required
              ? `Finish all ${required} challenges first.`
              : "This role has no challenges yet."}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {required
              ? `Applications here carry a verified score that covers every skill the role asks for. ${required - remaining} of ${required} done so far.`
              : "Applications open once the company's challenges are ready. Check back soon."}
          </p>
          {required > 0 && (
            <Button asChild className="mt-6 h-11 px-5 text-sm">
              <Link href={`/jobs/${job.slug}/challenges`}>
                {remaining === required
                  ? "Start the challenges"
                  : "Continue the challenges"}
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className={`gradient-ring ${card}`}>
            <div className="flex items-center justify-between gap-4">
              <Badge asChild className="h-7 px-3 font-semibold">
                <h2>Your verified score</h2>
              </Badge>
              <span className="text-3xl font-bold tracking-tight tabular-nums">
                <span className="text-gradient-brand">{score}</span>
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  / 100
                </span>
              </span>
            </div>
            <ul className="mt-5 divide-y divide-border text-sm">
              {challenges.map((challenge) => (
                <li
                  key={challenge.title}
                  className="flex items-center justify-between gap-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{challenge.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {challenge.skill}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{challenge.score}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-muted-foreground">
              The company sees this score, each submission and the grader&apos;s notes.
              Nothing else is needed.
            </p>
          </div>

          <div className="mt-8">
            <ApplyForm slug={job.slug} />
          </div>
        </>
      )}
    </div>
  );
}

export default function ApplyPage({ params }: ApplyPageProps) {
  return (
    <Suspense fallback={<ApplySkeleton />}>
      <Apply params={params} />
    </Suspense>
  );
}
