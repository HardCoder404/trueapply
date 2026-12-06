import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { CoachProvider, type ConversationSummary } from "./coach-context";
import { ConversationList } from "./conversation-list";
import { CoachSources, type SkillReading } from "./coach-sources";

// The coach as one workspace of a fixed height: conversations and what the
// coach reads on the left, the chat on the right, each scrolling on its own.
export function CoachShell({
  conversations,
  activeId,
  skills,
  openRoles,
  children,
}: {
  conversations: ConversationSummary[];
  activeId: string | null;
  skills: SkillReading[];
  openRoles: number;
  children: ReactNode;
}) {
  return (
    <CoachProvider
      // A deleted or new thread from the server starts the list afresh.
      key={conversations.map((c) => c.id).join()}
      initialConversations={conversations}
      initialActiveId={activeId}
    >
      <details className="group mb-4 rounded-3xl border border-border bg-card shadow-soft lg:hidden">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          Conversations
          <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <div className="max-h-80 overflow-y-auto border-t border-border p-3">
          <ConversationList />
        </div>
      </details>

      <div className="grid h-[calc(100dvh-13rem)] min-h-[32rem] overflow-hidden rounded-3xl border border-border bg-card shadow-soft lg:h-[calc(100dvh-17rem)] lg:min-h-[38rem] lg:grid-cols-[17.5rem_minmax(0,1fr)]">
        <aside className="hidden min-h-0 flex-col border-r border-border bg-muted/30 lg:flex">
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <ConversationList />
          </div>
          <CoachSources skills={skills} openRoles={openRoles} />
        </aside>
        <div className="flex min-h-0 min-w-0 flex-col">{children}</div>
      </div>
    </CoachProvider>
  );
}
