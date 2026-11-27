"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// A header link that knows whether it leads to the page being viewed, or to a
// page underneath it.
export function NavLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-11 shrink-0 items-center rounded-full px-3 text-sm transition-colors ${
        active
          ? "bg-accent font-semibold text-accent-foreground"
          : "font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
      }`}
    >
      {children}
    </Link>
  );
}
