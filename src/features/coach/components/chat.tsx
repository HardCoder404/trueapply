"use client";

import {
  ArrowUp,
  BookOpen,
  Briefcase,
  Check,
  Copy,
  Gauge,
  IndianRupee,
  Loader2,
  Square,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import type { CoachSource } from "@/db/schema";
import { cn } from "@/lib/utils";

import { useCoachStore } from "./coach-context";
import { MessageBody } from "./message-body";

export type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: CoachSource[] | null;
  // The tools the coach ran for this answer, in order.
  steps?: string[];
  stopped?: boolean;
};

// What each tool is called while it runs, and once it has run.
const toolLabels: Record<string, { running: string; done: string }> = {
  search_jobs: { running: "Searching open roles", done: "Searched open roles" },
  get_skill_trends: {
    running: "Reading skill demand and pay",
    done: "Read skill demand and pay",
  },
  compare_skills: {
    running: "Comparing your skills with the market",
    done: "Compared your skills with the market",
  },
  get_learning_resources: {
    running: "Finding learning resources",
    done: "Found learning resources",
  },
};

const starters = [
  {
    icon: Gauge,
    title: "Check my readiness",
    question: "How ready am I for a senior frontend role?",
  },
  {
    icon: IndianRupee,
    title: "Pay by skill",
    question: "Which skills pay the most on the platform right now?",
  },
  {
    icon: BookOpen,
    title: "What to learn next",
    question: "What should I learn next to raise my score?",
  },
  {
    icon: Briefcase,
    title: "Roles that fit",
    question: "Find remote roles that match my skills",
  },
];

type ChatProps = {
  conversationId: string | null;
  title: string | null;
  firstName: string | null;
  // Top verified skills, named in the welcome so it is clearly about them.
  skills: string[];
  openRoles: number;
  initialMessages: ChatMessage[];
  remaining: number;
  limit: number;
  // A question carried over from the dashboard, ready to send.
  initialDraft?: string;
};

type Streaming = {
  content: string;
  steps: string[];
  // The tool running right now, if any.
  running: string | null;
  sources: CoachSource[];
};

export function Chat({
  conversationId: initialConversationId,
  title: initialTitle,
  firstName,
  skills,
  openRoles,
  initialMessages,
  remaining,
  limit,
  initialDraft = "",
}: ChatProps) {
  const { addConversation, touchConversation, asked, clearAsked, setBusy } =
    useCoachStore();
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [title, setTitle] = useState(initialTitle);
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages);
  const [draft, setDraft] = useState(initialDraft);
  const [streaming, setStreaming] = useState<Streaming | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(remaining);
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const abort = useRef<AbortController | null>(null);
  // The answer so far, for when the reader presses Stop mid-stream.
  const partial = useRef<Streaming | null>(null);

  const pending = streaming !== null;
  useEffect(() => {
    const box = scroller.current;
    // An empty chat starts at its welcome; a conversation starts at its end.
    if (box && (messages.length || pending)) box.scrollTo({ top: box.scrollHeight });
  }, [messages, pending, streaming?.content, streaming?.steps.length]);

  // The side panel's questions land here and go out like a typed one.
  useEffect(() => {
    if (!asked) return;
    clearAsked();
    void send(asked.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- send reads fresh state each render
  }, [asked]);

  useEffect(() => setBusy(pending || left <= 0), [pending, left, setBusy]);

  // Leaving the page mid-answer drops the stream; the answer is still saved.
  useEffect(() => () => abort.current?.abort(), []);

  // The box grows with what is typed, up to about eight lines.
  useEffect(() => {
    const box = input.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${Math.min(box.scrollHeight, 176)}px`;
  }, [draft]);

  function show(next: Streaming) {
    partial.current = next;
    setStreaming(next);
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || streaming || left <= 0) return;
    setError(null);
    setDraft("");
    setMessages((list) => [
      ...list,
      { id: `local-${Date.now()}`, role: "user", content: message },
    ]);
    show({ content: "", steps: [], running: null, sources: [] });
    const controller = new AbortController();
    abort.current = controller;
    let state: Streaming = { content: "", steps: [], running: null, sources: [] };

    try {
      const response = await fetch("/api/coach", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ conversationId, message }),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const detail = await response.text();
        throw new Error(detail || `Request failed (${response.status})`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let newConversationId: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const event = JSON.parse(line) as {
            t: string;
            v?: unknown;
            conversationId?: string;
          };
          if (event.t === "token") {
            state = { ...state, content: state.content + String(event.v), running: null };
          } else if (event.t === "tool") {
            const tool = String(event.v);
            state = {
              ...state,
              running: tool,
              steps: state.steps.at(-1) === tool ? state.steps : [...state.steps, tool],
            };
          } else if (event.t === "sources") {
            state = { ...state, sources: event.v as CoachSource[] };
          } else if (event.t === "done") {
            newConversationId = event.conversationId ?? null;
          } else if (event.t === "error") {
            throw new Error(String(event.v));
          }
          show(state);
        }
      }

      finish(state, false);
      if (!conversationId && newConversationId) {
        // Keep the chat mounted: swap the URL in place and add the thread to the list.
        setConversationId(newConversationId);
        setTitle(message.slice(0, 60));
        window.history.replaceState(null, "", `/seeker/coach/${newConversationId}`);
        addConversation({
          id: newConversationId,
          title: message.slice(0, 60),
          updatedAt: new Date(),
        });
      } else if (conversationId) {
        touchConversation(conversationId);
      }
    } catch (caught) {
      if (controller.signal.aborted) {
        finish(partial.current ?? state, true);
        return;
      }
      setStreaming(null);
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      abort.current = null;
      input.current?.focus();
    }
  }

  function finish(state: Streaming, stopped: boolean) {
    setMessages((list) => [
      ...list,
      {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: state.content,
        sources: state.sources,
        steps: state.steps,
        stopped,
      },
    ]);
    setStreaming(null);
    partial.current = null;
    setLeft((n) => Math.max(0, n - 1));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft);
  }

  const empty = messages.length === 0 && !streaming;
  const used = limit - left;

  return (
    <>
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border px-4 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <CoachAvatar />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{title ?? "New chat"}</p>
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span
                aria-hidden
                className={cn(
                  "size-1.5 rounded-full",
                  streaming ? "animate-pulse bg-primary" : "bg-success-foreground",
                )}
              />
              {streaming ? (
                "Working"
              ) : (
                <>
                  Ready
                  <span className="hidden sm:inline">
                    {" "}
                    · reads live roles and your scores
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
      </header>

      <div
        ref={scroller}
        className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div className="mx-auto max-w-3xl space-y-8 px-4 py-6 sm:px-6">
          {empty && (
            <Welcome
              firstName={firstName}
              skills={skills}
              openRoles={openRoles}
              disabled={left <= 0}
              onPick={(question) => void send(question)}
            />
          )}

          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}

          {streaming && <Pending streaming={streaming} />}

          {error && (
            <p
              role="alert"
              className="rounded-2xl bg-warning px-4 py-3 text-sm text-warning-foreground"
            >
              {error}
            </p>
          )}
        </div>
      </div>

      <form
        onSubmit={onSubmit}
        className="shrink-0 border-t border-border bg-card px-4 pt-3 pb-3 sm:px-5"
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-end gap-2 rounded-2xl border border-border bg-background p-2 transition-colors focus-within:border-ring">
            <label htmlFor="coach-input" className="sr-only">
              Message the coach
            </label>
            <textarea
              ref={input}
              id="coach-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault();
                  void send(draft);
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder={
                left > 0
                  ? "Ask about roles, pay, or what to learn next…"
                  : "Daily limit reached. Back tomorrow."
              }
              disabled={left <= 0}
              className="max-h-44 min-h-10 flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] outline-none placeholder:text-muted-foreground"
            />
            {streaming ? (
              <Button
                type="button"
                size="icon"
                variant="outline"
                onClick={() => abort.current?.abort()}
                className="size-10 shrink-0"
                aria-label="Stop the answer"
              >
                <Square className="size-3.5 fill-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                size="icon"
                disabled={!draft.trim() || left <= 0}
                className="size-10 shrink-0"
                aria-label="Send"
              >
                <ArrowUp />
              </Button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-1 text-xs text-muted-foreground">
            <span className="hidden sm:inline">
              <Kbd>Enter</Kbd> to send · <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd> for a new
              line
            </span>
            <span className="flex items-center gap-2">
              <span
                aria-hidden
                className="h-1 w-16 overflow-hidden rounded-full bg-muted"
              >
                <span
                  className={cn(
                    "block h-full rounded-full",
                    left <= 5 ? "bg-warning-foreground" : "bg-brand",
                  )}
                  style={{ width: `${(used / limit) * 100}%` }}
                />
              </span>
              <span className="tabular-nums">
                {left} of {limit} messages left today
              </span>
            </span>
          </div>
        </div>
      </form>
    </>
  );
}

// Robot from Microsoft's Fluent Emoji set (MIT, licence in public/coach).
function CoachAvatar({ size = 32 }: { size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-accent ring-1 ring-border"
      style={{ width: size, height: size }}
    >
      <Image
        src="/coach/robot.png"
        alt=""
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
      />
    </span>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="rounded border border-border bg-muted px-1 py-px font-sans text-[10px] font-medium">
      {children}
    </kbd>
  );
}

function Welcome({
  firstName,
  skills,
  openRoles,
  disabled,
  onPick,
}: {
  firstName: string | null;
  skills: string[];
  openRoles: number;
  disabled: boolean;
  onPick: (question: string) => void;
}) {
  return (
    <div className="flex flex-col items-center pt-4 text-center sm:pt-10">
      <CoachAvatar size={64} />
      <h2 className="mt-4 text-2xl font-bold tracking-tight">
        {firstName
          ? `Hi ${firstName}, what are we working on?`
          : "What are we working on?"}
      </h2>
      <p className="mt-2 max-w-md text-sm text-pretty text-muted-foreground">
        {skills.length
          ? `I know your verified ${skills.join(", ")} scores and all ${openRoles} open roles here. Ask me anything about roles, pay or what to learn.`
          : `I read all ${openRoles} open roles here, and your verified scores once you have some. Ask about roles, pay or what to learn.`}
      </p>
      <ul className="mt-8 grid w-full grid-cols-1 gap-3 text-left sm:grid-cols-2">
        {starters.map(({ icon: Icon, title, question }) => (
          <li key={question}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onPick(question)}
              className="group flex h-full w-full items-start gap-3 rounded-2xl border border-border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-soft disabled:pointer-events-none disabled:opacity-50"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                <Icon className="size-4" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{title}</span>
                <span className="mt-0.5 block text-sm text-muted-foreground">
                  {question}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Steps({ steps, running }: { steps: string[]; running?: string | null }) {
  if (!steps.length) return null;
  return (
    <ol className="flex flex-wrap gap-1.5" aria-label="What the coach did">
      {[...new Set(steps)].map((step) => {
        const active = step === running;
        const label = toolLabels[step] ?? {
          running: "Working",
          done: "Looked something up",
        };
        return (
          <li
            key={step}
            className={cn(
              "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium",
              active
                ? "border-primary/40 bg-accent text-accent-foreground"
                : "border-border bg-muted/40 text-muted-foreground",
            )}
          >
            {active ? (
              <Loader2 className="size-3 animate-spin" aria-hidden />
            ) : (
              <Check className="size-3 text-success-foreground" aria-hidden />
            )}
            {active ? label.running : label.done}
          </li>
        );
      })}
    </ol>
  );
}

function Pending({ streaming }: { streaming: Streaming }) {
  return (
    <div className="flex gap-3" aria-live="polite">
      <CoachAvatar />
      <div className="min-w-0 flex-1 space-y-3 pt-1">
        <p className="text-sm font-semibold">Coach</p>
        <Steps steps={streaming.steps} running={streaming.running} />
        {streaming.content ? (
          <MessageBody text={streaming.content} />
        ) : (
          !streaming.running && (
            <span className="inline-flex gap-1 py-2" aria-label="Thinking">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="size-1.5 animate-bounce rounded-full bg-muted-foreground/60"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </span>
          )
        )}
      </div>
    </div>
  );
}

function Message({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <p className="max-w-[85%] rounded-2xl rounded-br-md bg-secondary px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap">
          {message.content}
        </p>
      </div>
    );
  }
  return (
    <div className="flex gap-3">
      <CoachAvatar />
      <div className="min-w-0 flex-1 space-y-3 pt-1">
        <p className="text-sm font-semibold">Coach</p>
        <Steps steps={message.steps ?? []} />
        {message.content && <MessageBody text={message.content} />}
        {message.stopped && (
          <p className="text-xs text-muted-foreground">
            Stopped here. The full answer is kept with this conversation.
          </p>
        )}
        {message.sources?.length ? <Cited sources={message.sources} /> : null}
        {message.content && <CopyButton text={message.content} />}
      </div>
    </div>
  );
}

function Cited({ sources }: { sources: CoachSource[] }) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold text-muted-foreground">
        Roles this answer used
      </p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {sources.map((source) => (
          <li key={source.slug}>
            <Link
              href={`/jobs/${source.slug}`}
              className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 transition-colors hover:border-primary/50"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-secondary text-xs font-bold">
                {source.company.charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{source.title}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {source.company}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
    >
      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      {copied ? "Copied" : "Copy"}
    </button>
  );
}
