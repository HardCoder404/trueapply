"use client";

import { MessageSquare, Plus, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { deleteConversation } from "../actions";
import { useCoachStore, type ConversationSummary } from "./coach-context";

const dayMs = 86_400_000;

// Today, Yesterday, Previous 7 days, then Older: the way chat apps file
// history, so a recent thread is found by when it happened.
function groupByDay(conversations: ConversationSummary[]) {
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const start = midnight.getTime();
  const groups = [
    { label: "Today", items: [] as ConversationSummary[] },
    { label: "Yesterday", items: [] as ConversationSummary[] },
    { label: "Previous 7 days", items: [] as ConversationSummary[] },
    { label: "Older", items: [] as ConversationSummary[] },
  ];
  for (const conversation of conversations) {
    const at = new Date(conversation.updatedAt).getTime();
    const index =
      at >= start ? 0 : at >= start - dayMs ? 1 : at >= start - 7 * dayMs ? 2 : 3;
    groups[index].items.push(conversation);
  }
  return groups.filter((group) => group.items.length);
}

export function ConversationList() {
  const { conversations, activeId } = useCoachStore();
  const [query, setQuery] = useState("");
  const wanted = query.trim().toLowerCase();
  const shown = wanted
    ? conversations.filter((c) => c.title.toLowerCase().includes(wanted))
    : conversations;

  return (
    <nav aria-label="Conversations" className="space-y-3">
      <Button asChild className="h-10 w-full justify-start px-4 text-sm">
        <Link href="/seeker/coach">
          <Plus data-icon="inline-start" />
          New chat
        </Link>
      </Button>

      {conversations.length > 3 && (
        <label className="flex h-9 items-center gap-2 rounded-full border border-border bg-card px-3 text-sm focus-within:border-ring">
          <Search className="size-3.5 text-muted-foreground" aria-hidden />
          <span className="sr-only">Search conversations</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search chats"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </label>
      )}

      {conversations.length === 0 ? (
        <p className="px-2 pt-2 text-xs leading-relaxed text-muted-foreground">
          Your conversations land here, so you can pick one up later.
        </p>
      ) : shown.length === 0 ? (
        <p className="px-2 pt-2 text-xs text-muted-foreground">
          No chat matches &ldquo;{query.trim()}&rdquo;.
        </p>
      ) : (
        groupByDay(shown).map((group) => (
          <div key={group.label}>
            <p className="px-2 pb-1 text-[11px] font-semibold text-muted-foreground">
              {group.label}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((conversation) => {
                const active = conversation.id === activeId;
                return (
                  <li key={conversation.id} className="group/item relative">
                    <Link
                      href={`/seeker/coach/${conversation.id}`}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl py-2 pr-10 pl-2.5 text-sm transition-colors",
                        active
                          ? "bg-card font-semibold text-foreground shadow-soft ring-1 ring-border"
                          : "text-muted-foreground hover:bg-card hover:text-foreground",
                      )}
                    >
                      <MessageSquare
                        className={cn(
                          "size-3.5 shrink-0",
                          active ? "text-primary" : "text-muted-foreground/70",
                        )}
                        aria-hidden
                      />
                      <span className="truncate">{conversation.title}</span>
                    </Link>
                    <form
                      action={deleteConversation}
                      className="absolute top-1/2 right-1 -translate-y-1/2"
                    >
                      <input
                        type="hidden"
                        name="conversationId"
                        value={conversation.id}
                      />
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground opacity-100 hover:text-destructive md:opacity-0 md:group-focus-within/item:opacity-100 md:group-hover/item:opacity-100"
                        aria-label={`Delete ${conversation.title}`}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </form>
                  </li>
                );
              })}
            </ul>
          </div>
        ))
      )}
    </nav>
  );
}
