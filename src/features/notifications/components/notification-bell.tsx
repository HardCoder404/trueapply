"use client";

import {
  Award,
  Bell,
  BriefcaseBusiness,
  CalendarX,
  CheckCheck,
  Hourglass,
  Mail,
  MailCheck,
  Route,
  Timer,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Popover } from "radix-ui";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";

import type { NotificationKind } from "@/lib/constants";
import { cn } from "@/lib/utils";

import { markAllNotificationsRead, markNotificationRead } from "../actions";
import { dayGroup, timeAgo } from "../time";

type Item = {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string | null;
  href: string;
  readAt: string | null;
  createdAt: string;
};

type Feed = { items: Item[]; latest: number; unread: number };

const look: Record<NotificationKind, { icon: LucideIcon; tone: string }> = {
  stage: { icon: Route, tone: "bg-accent text-accent-foreground" },
  live_round: { icon: Timer, tone: "bg-warning text-warning-foreground" },
  invite: { icon: Mail, tone: "bg-accent text-accent-foreground" },
  score: { icon: Award, tone: "bg-success text-success-foreground" },
  role_closed: { icon: BriefcaseBusiness, tone: "bg-secondary text-muted-foreground" },
  applicant: { icon: UserPlus, tone: "bg-accent text-accent-foreground" },
  invite_reply: { icon: MailCheck, tone: "bg-success text-success-foreground" },
  live_done: { icon: Timer, tone: "bg-success text-success-foreground" },
  teammate: { icon: Users, tone: "bg-accent text-accent-foreground" },
  waiting: { icon: Hourglass, tone: "bg-warning text-warning-foreground" },
  role_expired: { icon: CalendarX, tone: "bg-secondary text-muted-foreground" },
};

// The bell in the header: the latest notifications in a panel under it, a
// count on it while some are unread, and a live stream that brings new ones
// in without a reload.
export function NotificationBell({ emptyHint }: { emptyHint: string }) {
  const router = useRouter();
  const [feed, setFeed] = useState<Feed | null>(null);
  const [open, setOpen] = useState(false);
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [now, setNow] = useState(0);
  const [, startTransition] = useTransition();
  const latest = useRef(0);

  const load = useCallback(async () => {
    const response = await fetch("/api/notifications", { cache: "no-store" });
    if (!response.ok) return;
    const next = (await response.json()) as Feed;
    // Something new arrived after the first load: the page under the bell may
    // show it too, so it is refreshed as well.
    if (latest.current && next.latest > latest.current) router.refresh();
    latest.current = next.latest;
    setFeed(next);
    setNow(Date.now());
  }, [router]);

  useEffect(() => {
    let source: EventSource | null = null;
    const connect = () => {
      if (source || typeof EventSource === "undefined") return;
      source = new EventSource("/api/notifications/stream");
      source.onmessage = () => void load();
    };
    const disconnect = () => {
      source?.close();
      source = null;
    };
    // A hidden tab stops listening, and catches up when it is shown again.
    const onVisibility = () =>
      document.visibilityState === "visible" ? connect() : disconnect();

    connect();
    document.addEventListener("visibilitychange", onVisibility);
    const clock = setInterval(() => setNow(Date.now()), 60_000);
    return () => {
      disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      clearInterval(clock);
    };
  }, [load]);

  const unread = feed?.unread ?? 0;
  const items = (feed?.items ?? []).filter((item) => !onlyUnread || !item.readAt);

  function readOne(id: string) {
    setFeed(
      (current) =>
        current && {
          ...current,
          unread: Math.max(
            0,
            current.unread -
              (current.items.some((i) => i.id === id && !i.readAt) ? 1 : 0),
          ),
          items: current.items.map((item) =>
            item.id === id && !item.readAt
              ? { ...item, readAt: new Date().toISOString() }
              : item,
          ),
        },
    );
    startTransition(() => markNotificationRead(id));
  }

  function readAll() {
    const stamp = new Date().toISOString();
    setFeed(
      (current) =>
        current && {
          ...current,
          unread: 0,
          items: current.items.map((item) => ({ ...item, readAt: item.readAt ?? stamp })),
        },
    );
    startTransition(() => markAllNotificationsRead());
  }

  const groups: Array<{ label: string; items: Item[] }> = [];
  for (const item of items) {
    const label = dayGroup(new Date(item.createdAt), now);
    const group = groups.at(-1);
    if (group?.label === label) group.items.push(item);
    else groups.push({ label, items: [item] });
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        className={cn(
          "relative grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/40",
          open && "bg-secondary text-foreground",
        )}
      >
        <Bell className="size-5" aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-destructive px-1 text-[10px] leading-none font-bold text-white tabular-nums ring-2 ring-background"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="z-50 flex max-h-[min(34rem,calc(100dvh-5.5rem))] w-[min(25rem,calc(100vw-1.5rem))] origin-(--radix-popover-content-transform-origin) flex-col overflow-hidden rounded-3xl border border-border bg-popover text-popover-foreground shadow-lift outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="flex items-center justify-between gap-3 px-5 pt-4">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight">Notifications</h2>
              {unread > 0 && (
                <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground tabular-nums">
                  {unread} new
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={readAll}
              disabled={!unread}
              className="flex h-9 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-primary transition-colors hover:bg-accent disabled:pointer-events-none disabled:text-muted-foreground/60"
            >
              <CheckCheck className="size-4" aria-hidden />
              Mark all read
            </button>
          </div>

          <div
            role="group"
            aria-label="Show"
            className="mx-5 mt-3 grid grid-cols-2 rounded-full bg-secondary p-1 text-sm font-medium"
          >
            {[
              { value: false, label: "All" },
              { value: true, label: `Unread${unread ? ` (${unread})` : ""}` },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                aria-pressed={onlyUnread === tab.value}
                onClick={() => setOnlyUnread(tab.value)}
                className="h-8 rounded-full text-muted-foreground transition-colors aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-sm"
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-border">
            {feed === null ? (
              <ul aria-label="Loading" className="space-y-1 p-2">
                {[0, 1, 2].map((row) => (
                  <li key={row} className="flex gap-3 rounded-2xl p-3">
                    <span className="size-10 shrink-0 animate-pulse rounded-full bg-secondary" />
                    <span className="flex-1 space-y-2 pt-1">
                      <span className="block h-3 w-3/4 animate-pulse rounded-full bg-secondary" />
                      <span className="block h-2.5 w-1/2 animate-pulse rounded-full bg-secondary" />
                    </span>
                  </li>
                ))}
              </ul>
            ) : items.length === 0 ? (
              <div className="flex flex-col items-center px-8 py-12 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground">
                  <Bell className="size-5" aria-hidden />
                </span>
                <p className="mt-3 font-semibold">
                  {onlyUnread ? "You are all caught up" : "Nothing here yet"}
                </p>
                <p className="mt-1 text-sm text-pretty text-muted-foreground">
                  {onlyUnread ? "Every notification has been read." : emptyHint}
                </p>
              </div>
            ) : (
              groups.map((group) => (
                <section key={group.label} aria-label={group.label} className="px-2 pb-2">
                  <h3 className="px-3 pt-3 pb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    {group.label}
                  </h3>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => {
                      const { icon: Icon, tone } = look[item.kind];
                      return (
                        <li key={item.id}>
                          <Link
                            href={item.href}
                            onClick={() => {
                              readOne(item.id);
                              setOpen(false);
                            }}
                            className={cn(
                              "flex gap-3 rounded-2xl p-3 transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none",
                              !item.readAt && "bg-accent/40",
                            )}
                          >
                            <span
                              className={cn(
                                "grid size-10 shrink-0 place-items-center rounded-full",
                                tone,
                              )}
                            >
                              <Icon className="size-[18px]" aria-hidden />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span
                                className={cn(
                                  "block text-sm leading-snug",
                                  item.readAt
                                    ? "text-foreground/80"
                                    : "font-semibold text-foreground",
                                )}
                              >
                                {item.title}
                              </span>
                              {item.body && (
                                <span className="mt-0.5 line-clamp-2 block text-[13px] leading-snug text-muted-foreground">
                                  {item.body}
                                </span>
                              )}
                              <span className="mt-1 block text-xs text-muted-foreground">
                                {timeAgo(new Date(item.createdAt), now)}
                              </span>
                            </span>
                            {!item.readAt && (
                              <span className="mt-1.5 size-2.5 shrink-0 rounded-full bg-primary">
                                <span className="sr-only">Unread</span>
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))
            )}
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
