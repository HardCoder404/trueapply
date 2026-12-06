import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/page-header";
import { accountEmail } from "@/features/auth/account-email";
import { requireRole } from "@/features/auth/queries";
import { SeekerProfileForm } from "@/features/settings/components/seeker-profile-form";
import { dialCodes } from "@/features/settings/dial-codes";
import { savedKey } from "@/lib/saved-key";
import { SeekerProfileFormSkeleton } from "@/features/settings/components/seeker-profile-form-skeleton";

export const metadata: Metadata = {
  title: "Edit profile",
  robots: { index: false },
};

async function EditProfile() {
  await connection();
  const account = await requireRole("seeker");
  const signIn = await accountEmail(account);
  return (
    <SeekerProfileForm
      key={savedKey(account.name, account.seekerProfile)}
      user={account}
      signIn={signIn}
      dialCodes={dialCodes()}
      profile={account.seekerProfile}
    />
  );
}

export default function EditProfilePage() {
  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/seeker/profile">Your profile</BackLink>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Edit your <span className="text-gradient-hero">profile</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          What companies and your public portfolio show, and the contact details only
          companies you apply to see. Every field not marked optional counts toward 100%,
          which the blue tick needs. Saving takes you back to your profile.
        </p>
      </div>
      <Suspense fallback={<SeekerProfileFormSkeleton />}>
        <EditProfile />
      </Suspense>
    </div>
  );
}
