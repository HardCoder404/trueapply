import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { BackLink } from "@/components/layout/page-header";
import { accountEmail } from "@/features/auth/account-email";
import { requireRole } from "@/features/auth/queries";
import { SeekerSettingsView } from "@/features/settings/components/seeker-settings-view";
import { SeekerSettingsSkeleton } from "@/features/settings/components/seeker-settings-skeleton";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

async function Settings() {
  await connection();
  const account = await requireRole("seeker");
  const profile = account.seekerProfile;
  const { email, emailVerified } = await accountEmail(account);

  return (
    <SeekerSettingsView
      email={email}
      emailVerified={emailVerified}
      handle={account.handle}
      // A seeker who never saved a profile row is on the defaults.
      discoverable={profile?.discoverable ?? true}
      emailUpdates={profile?.emailUpdates ?? true}
      emailInvites={profile?.emailInvites ?? true}
    />
  );
}

export default function SeekerSettingsPage() {
  return (
    <div className="space-y-8">
      <div>
        <BackLink href="/seeker/profile">Your profile</BackLink>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
          Privacy, email and <span className="text-gradient-hero">account</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
          Who can find you, which emails reach you and how you sign in. What your profile
          says is edited on your profile.
        </p>
      </div>
      <Suspense fallback={<SeekerSettingsSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}
