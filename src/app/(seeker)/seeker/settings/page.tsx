import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/features/auth/queries";
import { SeekerSettingsForm } from "@/features/settings/components/seeker-settings-form";

export const metadata: Metadata = {
  title: "Settings",
  robots: { index: false },
};

async function Settings() {
  await connection();
  const account = await requireRole("seeker");
  return <SeekerSettingsForm user={account} profile={account.seekerProfile} />;
}

export default function SeekerSettingsPage() {
  return (
    <div className="mx-auto w-full max-w-2xl space-y-8">
      <div>
        <Badge className="h-7 px-3 font-semibold">Settings</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Your <span className="text-gradient-hero">profile</span>.
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          What companies and your public portfolio show. Email and password live in your
          account menu.
        </p>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <Settings />
      </Suspense>
    </div>
  );
}
