"use client";

import {
  ClipboardX,
  Clock,
  MessagesSquare,
  Play,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { startChallenge } from "../actions";
import { defenseMinutesPerQuestion, defenseQuestionCount } from "../authorship";
import { PendingButton } from "./pending-button";

type StartDialogProps = {
  challengeId: string;
  title: string;
  minutes: number;
  // "SQL", "Python"… or null for a written answer.
  language: string | null;
  runnable: boolean;
  aiAllowed: boolean;
  live: boolean;
  company: string;
};

// Start opens the rules for this challenge first. The clock only starts once
// the candidate has read them and ticked the box.
export function StartDialog({
  challengeId,
  title,
  minutes,
  language,
  runnable,
  aiAllowed,
  live,
  company,
}: StartDialogProps) {
  const [agreed, setAgreed] = useState(false);
  const explainMinutes = defenseQuestionCount * defenseMinutesPerQuestion;

  const rules: { icon: LucideIcon; title: string; body: string }[] = [
    {
      icon: Clock,
      title: `A ${minutes}-minute clock`,
      body: "It starts the moment you press Start and runs on real time. Closing the tab, refreshing or losing your connection does not pause it.",
    },
    {
      icon: Save,
      title: "Your work is saved",
      body: "The editor saves every 30 seconds. At 0:00 whatever it holds is submitted for you; if you were away, your last save is graded.",
    },
    aiAllowed
      ? {
          icon: Sparkles,
          title: "AI tools are allowed here",
          body: "Pasting is on. You are graded on what you catch and fix in the draft, not on whether you used help.",
        }
      : {
          icon: ClipboardX,
          title: "Type your own answer",
          body: "Pasting is off. Paste attempts, tab switches and time away from the page are recorded and shown to the company.",
        },
    ...(runnable
      ? [
          {
            icon: Play,
            title: "Run as often as you like",
            body: `Run checks your ${language} in the browser and shows the output. Running never submits anything.`,
          },
        ]
      : []),
    {
      icon: Send,
      title: "Submit when you are done",
      body: "You will be asked to confirm. After that your answer is final and grading starts.",
    },
    {
      icon: MessagesSquare,
      title: "Then explain your code",
      body: `You answer ${defenseQuestionCount} short questions about your own answer, about ${explainMinutes} minutes in all. The score counts only after that.`,
    },
    {
      icon: RotateCcw,
      title: "One attempt",
      body: live
        ? `This live round runs once and its result goes to ${company} only.`
        : `Each challenge can be taken once. The score goes on your portfolio and to ${company} when you apply.`,
    },
  ];

  return (
    <Dialog onOpenChange={(open) => !open && setAgreed(false)}>
      <DialogTrigger asChild>
        <Button className="h-10 w-full px-5 text-sm sm:w-auto">
          Start · {minutes} min
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-xl">
        <DialogHeader className="border-b border-border p-6 pr-12">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Before you start
          </p>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {title}
          </DialogTitle>
          <DialogDescription>
            {minutes} minutes · {language ?? "Written answer"} · Read this once; the clock
            is not running yet.
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-4 p-6">
          {rules.map((rule) => (
            <li key={rule.title} className="flex gap-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary">
                <rule.icon className="size-4 text-foreground/70" aria-hidden />
              </span>
              <span className="text-sm leading-relaxed text-foreground/80">
                <span className="block font-semibold text-foreground">{rule.title}</span>
                {rule.body}
              </span>
            </li>
          ))}
        </ul>

        <form
          action={startChallenge}
          className="space-y-4 border-t border-border bg-secondary/40 p-6"
        >
          <input type="hidden" name="challengeId" value={challengeId} />
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
            <input
              type="checkbox"
              name="agreed"
              value="1"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>
              I have read the rules and I am ready. Start the {minutes}-minute clock now.
            </span>
          </label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <DialogClose asChild>
              <Button type="button" variant="outline" className="h-10 px-5 text-sm">
                Not now
              </Button>
            </DialogClose>
            <PendingButton pendingText="Starting…" disabled={!agreed}>
              Start the challenge
            </PendingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
