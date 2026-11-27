import { currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { after, connection } from "next/server";
import { Suspense } from "react";

import { OverviewSkeleton } from "@/components/layout/dashboard-skeleton";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { SeekerOverview } from "@/features/analytics/components/seeker-overview";
import { seekerInsights } from "@/features/analytics/queries";
import { listSeekerApplications } from "@/features/applications/queries";
import { requireRole } from "@/features/auth/queries";
import { isVerifiedPerson } from "@/features/auth/verified";
import { listUserAttempts, listUserSkillScores } from "@/features/challenges/queries";
import { countPendingInvites } from "@/features/talent/queries";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false },
};

async function SeekerDashboard() {
  await connection();
  const account = await requireRole("seeker");
  const [scores, attempts, applications, pendingInvites, insights, clerkUser] =
    await Promise.all([
      listUserSkillScores(account.id),
      listUserAttempts(account.id),
      listSeekerApplications(account.id),
      countPendingInvites(account.id),
      seekerInsights(account.id),
      currentUser(),
    ]);

  // The tick means two things were checked: the email was confirmed at sign-in
  // and at least one skill was proven in a graded challenge.
  const emailVerified =
    clerkUser?.primaryEmailAddress?.verification?.status === "verified";
  // Pages that show this person to others read the stored copy, so keep it in
  // step with Clerk whenever the two differ.
  if (clerkUser && emailVerified !== account.emailVerified) {
    after(() =>
      getDb().update(users).set({ emailVerified }).where(eq(users.id, account.id)),
    );
  }

  return (
    <SeekerOverview
      name={account.name}
      handle={account.handle}
      // Clerk hands out a generated avatar when nobody uploaded one; the
      // initial reads better than that.
      photo={clerkUser?.hasImage ? clerkUser.imageUrl : null}
      verified={isVerifiedPerson(emailVerified, scores.length)}
      profile={account.seekerProfile}
      scores={scores}
      attempts={attempts}
      applications={applications}
      pendingInvites={pendingInvites}
      insights={insights}
    />
  );
}

export default function SeekerDashboardPage() {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <SeekerDashboard />
    </Suspense>
  );
}
