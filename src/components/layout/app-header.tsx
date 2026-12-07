import { Suspense } from "react";
import { UserButton } from "@clerk/nextjs";

import { NotificationBell } from "@/features/notifications/components/notification-bell";

import { AccountMenu, type AccountLink } from "./account-menu";
import { Wordmark } from "./wordmark";
import { NavLink } from "./nav-link";

type AppHeaderProps = {
  area: string;
  links?: Array<{ href: string; label: string }>;
  // Links added to the avatar menu, for pages that do not earn a place in the
  // bar itself.
  menu?: AccountLink[];
  // Edge to edge, for full-width workspaces.
  wide?: boolean;
  // What the empty notification panel says; the bell shows only when set.
  notifications?: string;
};

export function AppHeader({
  area,
  links = [],
  menu = [],
  wide = false,
  notifications,
}: AppHeaderProps) {
  return (
    <header
      data-site-header
      className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md"
    >
      <div
        className={`mx-auto flex h-16 w-full items-center justify-between ${wide ? "px-4 sm:px-6" : "max-w-[90rem] px-5 sm:px-8"}`}
      >
        <div className="flex shrink-0 items-center gap-3">
          <Wordmark />
          <span className="hidden rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground sm:inline">
            {area}
          </span>
        </div>
        <div className="flex min-w-0 items-center gap-2 pl-4 sm:gap-4">
          <nav
            aria-label="Workspace"
            className="flex min-w-0 [scrollbar-width:none] items-center gap-1 overflow-x-auto [mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)] sm:[mask-image:none] [&::-webkit-scrollbar]:hidden"
          >
            {links.map((link) => (
              <Suspense
                key={link.href}
                fallback={
                  <span className="flex h-11 shrink-0 items-center px-3 text-sm font-medium text-muted-foreground">
                    {link.label}
                  </span>
                }
              >
                <NavLink href={link.href}>{link.label}</NavLink>
              </Suspense>
            ))}
          </nav>
          {notifications && <NotificationBell emptyHint={notifications} />}
          {menu.length ? <AccountMenu links={menu} /> : <UserButton />}
        </div>
      </div>
    </header>
  );
}
