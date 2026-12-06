"use client";

import { ArrowUpRight } from "lucide-react";

import type { PersonalQuestion } from "../personal-questions";
import { useCoachStore } from "./coach-context";

// Questions built from the seeker's own scores and applications. A click
// sends one into the open chat.
export function AskAboutYou({ questions }: { questions: PersonalQuestion[] }) {
  const { ask, busy } = useCoachStore();
  if (!questions.length) return null;
  return (
    <section aria-labelledby="ask-about-you" className="border-t border-border p-3">
      <h2 id="ask-about-you" className="px-2 text-xs font-semibold">
        Ask about you
      </h2>
      <p className="px-2 pt-0.5 pb-2 text-[11px] text-muted-foreground">
        From your scores and applications
      </p>
      <ul className="space-y-1">
        {questions.map((q) => (
          <li key={q.question}>
            <button
              type="button"
              disabled={busy}
              onClick={(event) => {
                // On phones the panel sits in a drawer; close it to show the chat.
                event.currentTarget.closest("details")?.removeAttribute("open");
                ask(q.question);
              }}
              title={q.question}
              className="group flex w-full items-center justify-between gap-2 rounded-xl bg-card px-3 py-2 text-left text-sm ring-1 ring-border transition-colors hover:ring-primary/50 disabled:opacity-50"
            >
              <span className="truncate">{q.label}</span>
              <ArrowUpRight
                className="size-3.5 shrink-0 text-muted-foreground transition-colors group-hover:text-primary"
                aria-hidden
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
