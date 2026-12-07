import { Send, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { RecruiterInvitesSkeleton } from "@/app/(recruiter)/recruiter/skeletons";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { isVerifiedPerson } from "@/features/auth/verified";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { candidateLabel } from "@/features/talent/anonymous";
import { listCompanyInvites } from "@/features/talent/queries";
import { experienceLevelLabels } from "@/lib/constants";
import { formatDate, formatSalaryRange } from "@/lib/format";

import { Initials } from "@/components/layout/initials";
import { PageHeader } from "@/components/layout/page-header";
import { talentRef } from "@/features/talent/ref";

export const metadata: Metadata = {
  title: "Invitations",
  robots: { index: false },
};

const statusBadge = {
  pending: { variant: "warning", label: "Waiting" },
  accepted: { variant: "success", label: "Accepted" },
  declined: { variant: "outline", label: "Declined" },
} as const;

async function Invites() {
  await connection();
  const account = await requireRole("recruiter");
  const company = account.company;
  if (!company) return null;
  const rows = await listCompanyInvites(company.id);

  if (!rows.length) {
    return (
      <div className="rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-soft">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-br from-[#d4a9ff] to-[#8b4dff] text-white shadow-[inset_0_8px_18px_rgb(255_255_255_/_0.35)]">
          <Send className="size-7" strokeWidth={1.75} />
        </span>
        <p className="mt-5 text-lg font-bold tracking-tight">No invitations sent yet.</p>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Browse the talent pool or open a role&apos;s matches to invite someone.
        </p>
        <Button asChild size="lg" className="mt-7">
          <Link href="/recruiter/talent">Browse talent</Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {rows.map((invite) => {
        const revealed = invite.status === "accepted";
        const profile = invite.user.seekerProfile;
        return (
          <li
            key={invite.id}
            className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 p-5 sm:p-6">
              <div className="flex min-w-0 items-center gap-3">
                {revealed ? (
                  <Initials name={invite.user.name} />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-white"
                  >
                    <UserRound className="size-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <h2 className="flex items-center gap-1.5 font-bold tracking-tight">
                    {revealed &&
                      isVerifiedPerson(
                        invite.user.emailVerified,
                        invite.user.skillScores.length,
                        invite.user.seekerProfile,
                      ) && <VerifiedTick className="order-last size-5" />}
                    {revealed ? (
                      invite.user.handle ? (
                        <Link
                          href={`/u/${invite.user.handle}`}
                          className="tap-target underline-offset-4 hover:underline"
                        >
                          {invite.user.name}
                        </Link>
                      ) : (
                        invite.user.name
                      )
                    ) : (
                      <Link
                        href={`/recruiter/talent/${talentRef(company.id, invite.userId)}`}
                        className="tap-target underline-offset-4 hover:underline"
                      >
                        {candidateLabel(invite.userId)}
                      </Link>
                    )}
                  </h2>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {[
                      profile?.experienceLevel &&
                        experienceLevelLabels[profile.experienceLevel],
                      profile?.location,
                      `for ${invite.job.title}`,
                      formatSalaryRange(invite.salaryMin, invite.salaryMax),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground">
                  {formatDate(invite.respondedAt ?? invite.createdAt)}
                </span>
                <Badge variant={statusBadge[invite.status].variant} className="h-7 px-3">
                  {statusBadge[invite.status].label}
                </Badge>
              </div>
            </div>
            {(invite.status === "declined" && invite.declineReason) || revealed ? (
              <div className="border-t border-border bg-muted/40 p-5 text-sm sm:px-6">
                {revealed ? (
                  <p>
                    Identity revealed. They are at the Interview stage in{" "}
                    <Link
                      href={`/recruiter/jobs/${invite.job.id}/applicants`}
                      className="tap-target font-medium text-primary underline-offset-4 hover:underline"
                    >
                      the pipeline
                    </Link>
                    .
                  </p>
                ) : (
                  <p className="text-muted-foreground">
                    Their reason: {invite.declineReason}
                  </p>
                )}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export default function RecruiterInvitesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Invitations"
        title={
          <>
            Who you <span className="text-gradient-hero">reached out to</span>.
          </>
        }
        description="Names unlock when a candidate accepts. Declines come with their reason."
        actions={
          <Button asChild variant="outline" className="h-11 px-5">
            <Link href="/recruiter/talent">Browse talent</Link>
          </Button>
        }
      />
      <Suspense fallback={<RecruiterInvitesSkeleton />}>
        <Invites />
      </Suspense>
    </div>
  );
}
