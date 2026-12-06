import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SeekerInsights } from "@/features/analytics/components/seeker-insights";
import { skillInsights } from "@/features/analytics/insights";
import { seekerInsights } from "@/features/analytics/queries";
import { requireRole } from "@/features/auth/queries";
import { SeekerInsightsSkeleton } from "@/features/analytics/components/seeker-insights-skeleton";

export const metadata: Metadata = {
  title: "Insights",
  robots: { index: false },
};

const label = "h-7 px-3 font-semibold";

async function Insights() {
  await connection();
  const account = await requireRole("seeker");
  const data = await seekerInsights(account.id);
  const { applications } = data;

  if (!data.percentiles.length && !applications.total) {
    return (
      <div className="gradient-ring rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <p className="text-xl font-bold tracking-tight">Nothing to measure yet.</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Take one graded challenge and this page fills with your standing, your progress
          and what the market pays for your skills.
        </p>
        <Button asChild className="mt-6 h-11 px-5 text-sm">
          <Link href="/jobs">Find a role to try</Link>
        </Button>
      </div>
    );
  }

  return <SeekerInsights insights={skillInsights(data)} applications={applications} />;
}

export default function InsightsPage() {
  return (
    <div className="space-y-8">
      <div>
        <Badge className={label}>Insights</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Your numbers, <span className="text-gradient-hero">in context</span>.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Which skills are ready to show, which ones the market wants that you have not
          proven yet, and how far your applications get.
        </p>
      </div>
      <Suspense fallback={<SeekerInsightsSkeleton />}>
        <Insights />
      </Suspense>
    </div>
  );
}
