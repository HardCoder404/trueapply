import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { CoachSkeleton } from "@/features/coach/components/coach-skeleton";
import { CoachHeading } from "@/features/coach/components/coach-heading";
import { CoachWorkspace } from "@/features/coach/components/coach-workspace";

export const metadata: Metadata = {
  title: "Career coach",
  robots: { index: false },
};

type CoachPageProps = PageProps<"/seeker/coach">;

async function NewConversation({ searchParams }: Pick<CoachPageProps, "searchParams">) {
  await connection();
  const asked = (await searchParams).q;
  return (
    <CoachWorkspace
      conversationId={null}
      draft={typeof asked === "string" ? asked.trim().slice(0, 300) : ""}
    />
  );
}

export default function CoachPage({ searchParams }: CoachPageProps) {
  return (
    <div className="space-y-6">
      <CoachHeading />
      <Suspense fallback={<CoachSkeleton />}>
        <NewConversation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
