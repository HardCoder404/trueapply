import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { WaveArt } from "@/components/decor/wave-art";
import { Wordmark } from "@/components/layout/wordmark";
import { OnboardingForm } from "@/features/auth/components/onboarding-form";
import { OnboardingSkeleton } from "@/features/auth/components/onboarding-skeleton";
import { dashboardPath, getCurrentUser } from "@/features/auth/queries";
import { userRoles, type UserRole } from "@/lib/constants";
import { clerkUserOrNull } from "@/features/auth/clerk-user";

export const metadata: Metadata = {
  title: "Set up your account",
  robots: { index: false },
};

function roleFromMetadata(value: unknown): UserRole | null {
  return userRoles.find((role) => role === value) ?? null;
}

async function OnboardingFormForUser() {
  await connection();
  const { isAuthenticated, redirectToSignIn } = await auth();
  if (!isAuthenticated) return redirectToSignIn();

  const account = await getCurrentUser();
  if (account) redirect(dashboardPath(account.role));

  const clerkUser = await clerkUserOrNull();
  const email = clerkUser?.primaryEmailAddress?.emailAddress ?? null;
  const defaultName = [clerkUser?.firstName, clerkUser?.lastName]
    .filter(Boolean)
    .join(" ");

  return (
    <OnboardingForm
      defaultName={defaultName}
      defaultRole={roleFromMetadata(clerkUser?.unsafeMetadata.role)}
      emailDomain={email?.split("@")[1]?.toLowerCase() ?? null}
    />
  );
}

export default function OnboardingPage() {
  return (
    // On a laptop the screen is one window high and the page never scrolls.
    // The set-up block sits in the middle at a capped height; only the
    // details card scrolls when it holds more than fits.
    <main
      id="main"
      className="relative flex flex-1 flex-col overflow-hidden lg:h-dvh lg:flex-none"
    >
      <WaveArt
        variant="hero"
        eager
        sizes="28rem"
        className="pointer-events-none absolute top-0 left-0 w-[18rem] sm:w-[28rem]"
      />
      <div className="relative mx-auto flex w-full max-w-7xl items-center px-5 py-2 sm:px-8">
        <Wordmark />
      </div>

      <div className="relative mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-5 pb-5 sm:px-8 sm:pb-8 lg:justify-center lg:pb-4">
        <Suspense fallback={<OnboardingSkeleton />}>
          <OnboardingFormForUser />
        </Suspense>
      </div>
    </main>
  );
}
