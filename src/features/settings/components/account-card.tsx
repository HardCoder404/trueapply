"use client";

import { useClerk } from "@clerk/nextjs";
import { LogOut, ShieldCheck } from "lucide-react";

import { Button } from "@/components/ui/button";

// The sign-in side of the account. Email addresses, password and photo are
// kept by the sign-in provider, so this opens its account window instead of
// rebuilding those forms.
export function AccountCard({
  email,
  emailVerified,
}: {
  email: string;
  emailVerified: boolean;
}) {
  const clerk = useClerk();

  return (
    <section
      aria-labelledby="account-heading"
      className="ink-panel rounded-3xl p-6 sm:p-7"
    >
      <h2
        id="account-heading"
        className="inline-flex h-7 w-fit items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold"
      >
        <ShieldCheck className="size-3.5" aria-hidden />
        Account
      </h2>
      <p className="mt-5 text-sm text-white/60">Signed in as</p>
      <p className="truncate text-lg font-semibold">{email}</p>
      <p className="mt-2 inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
        {emailVerified ? "Email confirmed" : "Email not confirmed yet"}
      </p>
      <p className="mt-5 text-sm text-pretty text-white/60">
        Email addresses, password, profile photo and the devices you are signed in on are
        managed in your account window.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => clerk.openUserProfile()}
          className="inline-flex h-11 items-center rounded-full bg-white px-5 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]"
        >
          Manage account
        </button>
        <Button
          type="button"
          variant="ink"
          onClick={() => clerk.signOut({ redirectUrl: "/" })}
          className="h-11 px-5 text-sm"
        >
          <LogOut aria-hidden />
          Sign out
        </Button>
      </div>
    </section>
  );
}
