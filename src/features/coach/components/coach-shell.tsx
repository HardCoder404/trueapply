import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { CoachProvider, type ConversationSummary } from "./coach-context";
import { ConversationList } from "./conversation-list";

export function CoachShell({
  conversations,
  activeId,
  children,
}: {
  conversations: ConversationSummary[];
  activeId: string | null;
  children: ReactNode;
}) {
  return (
    <CoachProvider initialConversations={conversations} initialActiveId={activeId}>
      <div className="grid gap-8 lg:grid-cols-[17rem_1fr]">
        <aside>
          <details className="group rounded-3xl border border-border bg-card shadow-soft lg:hidden">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              Conversations
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-border p-3">
              <ConversationList />
            </div>
          </details>
          <div className="hidden lg:sticky lg:top-24 lg:block">
            <ConversationList />
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </CoachProvider>
  );
}
