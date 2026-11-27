import { currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { OverviewSkeleton } from "@/components/layout/dashboard-skeleton";
import { requireRole } from "@/features/auth/queries";
import { isVerifiedPerson } from "@/features/auth/verified";
import { listUserSkillScores } from "@/features/challenges/queries";
import { SeekerProfileView } from "@/features/settings/components/seeker-profile-view";

export const metadata: Metadata = {
  title: "Profile",
  robots: { index: false },
};

type ProfilePageProps = PageProps<"/seeker/profile">;

async function Profile({ searchParams }: Pick<ProfilePageProps, "searchParams">) {
  await connection();
  const account = await requireRole("seeker");
  const [scores, clerkUser, query] = await Promise.all([
    listUserSkillScores(account.id),
    currentUser(),
    searchParams,
  ]);

  return (
    <SeekerProfileView
      name={account.name}
      handle={account.handle}
      // Clerk hands out a generated avatar when nobody uploaded one; the
      // initial reads better than that.
      photo={clerkUser?.hasImage ? clerkUser.imageUrl : null}
      verified={isVerifiedPerson(account.emailVerified, scores.length)}
      profile={account.seekerProfile}
      scores={scores}
      saved={query.saved === "1"}
    />
  );
}

export default function SeekerProfilePage({ searchParams }: ProfilePageProps) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Profile searchParams={searchParams} />
    </Suspense>
  );
}
