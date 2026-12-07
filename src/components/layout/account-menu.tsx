"use client";

import { UserButton } from "@clerk/nextjs";
import { Building2, Settings, UserRound } from "lucide-react";

const icons = { profile: UserRound, settings: Settings, company: Building2 };

export type AccountLink = { href: string; label: string; icon: keyof typeof icons };

// The avatar menu with the workspace's own links above the sign-in provider's
// entries (manage account, sign out).
export function AccountMenu({ links }: { links: AccountLink[] }) {
  return (
    <UserButton>
      <UserButton.MenuItems>
        {links.map(({ href, label, icon }) => {
          const Icon = icons[icon];
          return (
            <UserButton.Link
              key={href}
              href={href}
              label={label}
              labelIcon={<Icon className="size-4" />}
            />
          );
        })}
      </UserButton.MenuItems>
    </UserButton>
  );
}
