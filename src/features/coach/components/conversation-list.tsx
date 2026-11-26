"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

import { deleteConversation } from "../actions";
import { useCoachStore } from "./coach-context";

export function ConversationList() {
  const { conversations, activeId } = useCoachStore();

  return (
    <nav aria-label="Conversations" className="space-y-3">
      <Button
        asChild
        variant="outline"
        className="h-11 w-full justify-start px-4 text-sm"
      >
        <Link href="/seeker/coach">
          <Plus data-icon="inline-start" />
          New conversation
        </Link>
      </Button>
      {conversations.length > 0 && (
        <ul className="space-y-1">
          {conversations.map((conversation) => {
            const active = conversation.id === activeId;
            return (
              <li key={conversation.id} className="group flex items-center gap-1">
                <Link
                  href={`/seeker/coach/${conversation.id}`}
                  className={cn(
                    "min-w-0 flex-1 rounded-2xl px-4 py-2 text-sm transition-colors",
                    active
                      ? "bg-accent font-semibold text-accent-foreground"
                      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <span className="block truncate">{conversation.title}</span>
                  <span
                    className={cn(
                      "block text-[11px] font-normal tabular-nums",
                      active ? "text-accent-foreground/70" : "text-muted-foreground",
                    )}
                  >
                    {formatDate(conversation.updatedAt)}
                  </span>
                </Link>
                <form action={deleteConversation}>
                  <input type="hidden" name="conversationId" value={conversation.id} />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon"
                    className="size-11 text-muted-foreground opacity-60 hover:opacity-100 md:size-9"
                    aria-label={`Delete ${conversation.title}`}
                  >
                    <Trash2 />
                  </Button>
                </form>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
