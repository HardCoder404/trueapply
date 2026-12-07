import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { accountEmail } from "@/features/auth/account-email";
import { requireRole } from "@/features/auth/queries";
import { verificationGaps } from "@/features/auth/verified";
import { listUserAttempts, listUserSkillScores } from "@/features/challenges/queries";
import { SeekerProfileView } from "@/features/settings/components/seeker-profile-view";
import { coverUrl } from "@/features/settings/cover";
import { SeekerProfileSkeleton } from "@/features/settings/components/seeker-profile-skeleton";
import { clerkUserOrNull } from "@/features/auth/clerk-user";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false },
};

type ProfilePageProps = PageProps<"/seeker/profile">;

async function Profile({ searchParams }: Pick<ProfilePageProps, "searchParams">) {
  await connection();
  const account = await requireRole("seeker");
  const [scores, attempts, clerkUser, query, { email, emailVerified }] =
    await Promise.all([
      listUserSkillScores(account.id),
      listUserAttempts(account.id),
      clerkUserOrNull(),
      searchParams,
      accountEmail(account),
    ]);

  return (
    <SeekerProfileView
      userId={account.id}
      name={account.name}
      handle={account.handle}
      // Clerk hands out a generated avatar when nobody uploaded one; the
      // initial reads better than that.
      photo={clerkUser?.hasImage ? clerkUser.imageUrl : null}
      cover={coverUrl(account.id, account.seekerProfile?.coverUpdatedAt)}
      email={email}
      emailVerified={emailVerified}
      gaps={verificationGaps(emailVerified, scores.length, account.seekerProfile)}
      profile={account.seekerProfile}
      scores={scores}
      graded={attempts.filter((attempt) => attempt.status === "evaluated").length}
      joined={account.createdAt}
      saved={query.saved === "1"}
    />
  );
}

export default function SeekerProfilePage({ searchParams }: ProfilePageProps) {
  return (
    <Suspense fallback={<SeekerProfileSkeleton />}>
      <Profile searchParams={searchParams} />
    </Suspense>
  );
}
