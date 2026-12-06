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

type ConversationPageProps = PageProps<"/seeker/coach/[id]">;

async function Conversation({ params }: Pick<ConversationPageProps, "params">) {
  await connection();
  return <CoachWorkspace conversationId={(await params).id} />;
}

export default function ConversationPage({ params }: ConversationPageProps) {
  return (
    <div className="space-y-6">
      <CoachHeading />
      <Suspense fallback={<CoachSkeleton />}>
        <Conversation params={params} />
      </Suspense>
    </div>
  );
}
