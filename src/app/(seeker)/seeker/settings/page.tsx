import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { PageHeader } from "@/components/layout/page-header";
import { requireRole } from "@/features/auth/queries";
import { SeekerSettingsView } from "@/features/settings/components/seeker-settings-view";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

async function Settings() {
  await connection();
  const account = await requireRole("seeker");
  const profile = account.seekerProfile;

  return (
    <SeekerSettingsView
      email={account.email}
      emailVerified={account.emailVerified}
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
      <PageHeader
        eyebrow="Settings"
        title={
          <>
            Privacy, email and <span className="text-gradient-hero">account</span>.
          </>
        }
        description="Who can find you, which emails reach you and how you sign in. What your profile says is edited on your profile."
      />
      <Suspense fallback={<DashboardSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}
