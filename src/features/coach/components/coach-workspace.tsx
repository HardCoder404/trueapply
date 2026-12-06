import { notFound } from "next/navigation";

import { requireRole } from "@/features/auth/queries";
import { listUserSkillScores } from "@/features/challenges/queries";

import {
  countMessagesToday,
  countOpenRoles,
  dailyMessageLimit,
  getConversation,
  listConversations,
} from "../queries";
import { Chat } from "./chat";
import { CoachShell } from "./coach-shell";

// Loads everything the coach page shows: the chat itself, the list of past
// conversations, and what the coach reads (verified skills, open roles).
export async function CoachWorkspace({
  conversationId,
  draft = "",
}: {
  conversationId: string | null;
  draft?: string;
}) {
  const account = await requireRole("seeker");
  const [conversation, conversations, used, skills, openRoles] = await Promise.all([
    conversationId ? getConversation(conversationId, account.id) : null,
    listConversations(account.id),
    countMessagesToday(account.id),
    listUserSkillScores(account.id),
    countOpenRoles(),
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
      skills={skills.map((s) => ({ skill: s.skill, score: s.score }))}
      openRoles={openRoles}
    >
      <Chat
        key={conversation?.id ?? "new"}
        conversationId={conversation?.id ?? null}
        title={conversation?.title ?? null}
        firstName={account.name.split(" ")[0] || null}
        skills={skills.slice(0, 3).map((s) => s.skill)}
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
