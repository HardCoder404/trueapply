import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/features/auth/queries";
import { InviteCard } from "@/features/talent/components/invite-card";
import { listSeekerInvites } from "@/features/talent/queries";
import { InvitesSkeleton } from "@/features/talent/components/invites-skeleton";

export const metadata: Metadata = {
  title: "Interview invitations",
  robots: { index: false },
};

async function Invites() {
  await connection();
  const account = await requireRole("seeker");
  const rows = await listSeekerInvites(account.id);
  const discoverable = account.seekerProfile?.discoverable ?? true;

  if (!rows.length) {
    return (
      <div className="gradient-ring rounded-3xl bg-card px-6 py-12 text-center shadow-soft">
        <p className="text-xl font-bold tracking-tight">No invitations yet.</p>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          {discoverable
            ? "Companies find you through graded challenges. Every verified skill raises your odds."
            : "You are hidden from the talent pool. Turn on discovery in settings to receive invitations."}
        </p>
        <Button asChild className="mt-6 h-11 px-5 text-sm">
          <Link href={discoverable ? "/jobs" : "/seeker/settings"}>
            {discoverable ? "Take a challenge" : "Open settings"}
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {rows.map((invite) => (
        <InviteCard key={invite.id} invite={invite} />
      ))}
    </ul>
  );
}

export default function SeekerInvitesPage() {
  return (
    <div className="space-y-8">
      <div>
        <Badge className="h-7 px-3 font-semibold">Invitations</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Companies that <span className="text-gradient-hero">came to you</span>.
        </h1>
        <p className="mt-3 max-w-xl text-muted-foreground">
          They saw your scores, not your name. Accept to reveal your profile and jump
          straight to the interview stage.
        </p>
      </div>
      <Suspense fallback={<InvitesSkeleton />}>
        <Invites />
      </Suspense>
    </div>
  );
}
