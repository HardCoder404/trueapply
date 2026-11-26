import { UserButton } from "@clerk/nextjs";
import Link from "next/link";

import { Wordmark } from "./wordmark";

type AppHeaderProps = {
  area: string;
  links?: Array<{ href: string; label: string }>;
};

export function AppHeader({ area, links = [] }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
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
              <Link
                key={link.href}
                href={link.href}
                className="flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <UserButton />
        </div>
      </div>
    </header>
  );
}
