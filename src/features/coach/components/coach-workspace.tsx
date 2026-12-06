import { notFound } from "next/navigation";

import { requireRole } from "@/features/auth/queries";
import { listUserSkillScores } from "@/features/challenges/queries";

import {
  countMessagesToday,
  countOpenRoles,
  dailyMessageLimit,
  getConversation,
  listApplicationsForCoach,
  listConversations,
} from "../queries";
import { personalQuestions } from "../personal-questions";
import { Chat } from "./chat";
import { CoachShell } from "./coach-shell";

// Loads everything the coach page shows: the chat itself, the list of past
// conversations, and questions built from the seeker's scores and applications.
export async function CoachWorkspace({
  conversationId,
  draft = "",
}: {
  conversationId: string | null;
  draft?: string;
}) {
  const account = await requireRole("seeker");
  const [conversation, conversations, used, skills, openRoles, applications] =
    await Promise.all([
      conversationId ? getConversation(conversationId, account.id) : null,
      listConversations(account.id),
      countMessagesToday(account.id),
      listUserSkillScores(account.id),
      countOpenRoles(),
      listApplicationsForCoach(account.id),
    ]);
  if (conversationId && !conversation) notFound();

  return (
    <CoachShell
      conversations={conversations.map((c) => ({
        id: c.id,
        title: c.title,
        updatedAt: c.updatedAt,
      }))}
      activeId={conversation?.id ?? null}
      questions={personalQuestions({
        skills: skills.map((s) => ({ skill: s.skill, score: s.score })),
        applications,
      })}
    >
      <Chat
        key={conversation?.id ?? "new"}
        conversationId={conversation?.id ?? null}
        title={conversation?.title ?? null}
        firstName={account.name.split(" ")[0] || null}
        skills={skills.slice(0, 3).map((s) => s.skill)}
        openRoles={openRoles}
        initialMessages={(conversation?.messages ?? []).map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          sources: m.sources,
          steps: m.toolsUsed ?? [],
        }))}
        remaining={Math.max(0, dailyMessageLimit - used)}
        limit={dailyMessageLimit}
        initialDraft={draft}
      />
    </CoachShell>
  );
}
