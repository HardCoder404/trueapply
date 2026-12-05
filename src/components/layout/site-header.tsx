import { Show, UserButton } from "@clerk/nextjs";
import { Menu } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

import { HeaderScrollState } from "./header-scroll-state";
import { Wordmark } from "./wordmark";

const navLinks = [
  { href: "/jobs", label: "Jobs" },
  { href: "/#categories", label: "Categories" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/register?role=recruiter", label: "For Employers" },
];

function AuthButtons() {
  return (
    <>
      <Show when="signed-out">
        <Button
          asChild
          variant="ghost"
          className="hidden h-11 px-4 text-sm sm:inline-flex md:h-10"
        >
          <Link href="/login">Log In</Link>
        </Button>
        <Button asChild variant="dark" className="h-11 px-5 text-sm md:h-10">
          <Link href="/register">Sign Up</Link>
        </Button>
      </Show>
      <Show when="signed-in">
        <Button
          asChild
          variant="ghost"
          className="hidden h-11 px-4 text-sm min-[360px]:inline-flex md:h-10"
        >
          <Link href="/dashboard">Dashboard</Link>
        </Button>
        <UserButton />
      </Show>
    </>
  );
}

function MobileMenu() {
  return (
    <details className="relative md:hidden">
      <summary
        aria-label="Open menu"
        className="grid size-11 cursor-pointer list-none place-items-center rounded-full transition-colors hover:bg-secondary"
      >
        <Menu className="size-5" />
      </summary>
      <nav
        aria-label="Primary"
        className="absolute top-full right-0 z-50 mt-2 w-60 rounded-3xl border border-border bg-card p-2 shadow-lift"
      >
        {navLinks.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="flex h-11 items-center rounded-full px-4 text-[15px] font-medium transition-colors hover:bg-secondary"
          >
            {link.label}
          </Link>
        ))}
        <Suspense fallback={null}>
          <Show when="signed-out">
            <Link
              href="/login"
              className="flex h-11 items-center rounded-full px-4 text-[15px] font-medium transition-colors hover:bg-secondary sm:hidden"
            >
              Log In
            </Link>
          </Show>
          {/* The header drops its Dashboard button on the narrowest phones. */}
          <Show when="signed-in">
            <Link
              href="/dashboard"
              className="flex h-11 items-center rounded-full px-4 text-[15px] font-medium transition-colors hover:bg-secondary min-[360px]:hidden"
            >
              Dashboard
            </Link>
          </Show>
        </Suspense>
      </nav>
    </details>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 transition-[background-color,backdrop-filter] duration-300 data-[scrolled=true]:bg-background/85 data-[scrolled=true]:backdrop-blur-md print:hidden">
      <HeaderScrollState />
      <div className="mx-auto flex h-16 w-full max-w-[100rem] items-center justify-between px-5 sm:px-8 lg:h-[4.5rem]">
        <Wordmark />

        <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="tap-target text-[15px] font-medium text-foreground/85 transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Suspense fallback={<span className="h-11 w-28" aria-hidden />}>
            <AuthButtons />
          </Suspense>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
