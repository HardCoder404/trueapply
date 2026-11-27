import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { DashboardSkeleton } from "@/components/layout/dashboard-skeleton";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/features/auth/queries";
import { Chat } from "@/features/coach/components/chat";
import { CoachShell } from "@/features/coach/components/coach-shell";
import {
  countMessagesToday,
  dailyMessageLimit,
  listConversations,
} from "@/features/coach/queries";

export const metadata: Metadata = {
  title: "Career coach",
  robots: { index: false },
};

type CoachPageProps = PageProps<"/seeker/coach">;

async function NewConversation({ searchParams }: Pick<CoachPageProps, "searchParams">) {
  await connection();
  const account = await requireRole("seeker");
  const asked = (await searchParams).q;
  const [conversations, used] = await Promise.all([
    listConversations(account.id),
    countMessagesToday(account.id),
  ]);

  return (
    <CoachShell
      conversations={conversations.map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
      }))}
      activeId={null}
    >
      <Chat
        conversationId={null}
        initialMessages={[]}
        remaining={Math.max(0, dailyMessageLimit - used)}
        initialDraft={typeof asked === "string" ? asked.trim().slice(0, 300) : ""}
      />
    </CoachShell>
  );
}

export default function CoachPage({ searchParams }: CoachPageProps) {
  return (
    <div className="space-y-8">
      <div>
        <Badge className="h-7 px-3 font-semibold">Career coach</Badge>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Advice with <span className="text-gradient-hero">receipts</span>.
        </h1>
      </div>
      <Suspense fallback={<DashboardSkeleton />}>
        <NewConversation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
