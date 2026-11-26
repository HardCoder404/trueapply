import {
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  Gauge,
  IndianRupee,
  Sparkles,
  Trophy,
} from "lucide-react";
import Link from "next/link";

import { GithubIcon } from "@/components/decor/github-icon";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/lib/constants";

import { Wordmark } from "./wordmark";

const repo = "https://github.com/HardCoder404/trueapply";

const columns = [
  {
    title: "Product",
    links: [
      { href: "/jobs", label: "Open roles" },
      { href: "/#categories", label: "Categories" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#ecosystem", label: "Response pledge" },
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Job seekers",
    links: [
      { href: "/register", label: "Create account" },
      { href: "/seeker/applications", label: "Applications" },
      { href: "/seeker/insights", label: "Insights" },
      { href: "/seeker/coach", label: "AI coach" },
    ],
  },
  {
    title: "Employers",
    links: [
      { href: "/register?role=recruiter", label: "Post a role" },
      { href: "/recruiter/talent", label: "Talent pool" },
      { href: "/recruiter/analytics", label: "Analytics" },
      { href: "/recruiter/invites", label: "Invites" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/dashboard", label: "Dashboard" },
      { href: "/onboarding", label: "Onboarding" },
    ],
  },
];

// The rules the product runs on, gliding past once more where people look for the fine print.
const ticker = [
  { icon: IndianRupee, text: "Salary shown on every listing" },
  { icon: Gauge, text: "Reality Score on every role" },
  { icon: Clock, text: "Seven-day reply window" },
  { icon: Sparkles, text: "Free for job seekers" },
  { icon: BadgeCheck, text: "Verified company domains" },
  { icon: Trophy, text: "Graded challenges, not keywords" },
];

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t">
      <div className="mx-auto w-full max-w-[100rem] px-5 pt-12 sm:px-8 sm:pt-14">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
          <div>
            <Wordmark />
            <p className="mt-5 text-xl font-bold tracking-tight">
              Stay connected with {siteConfig.name}
            </p>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Built in public. Follow the repository to catch new verified roles, product
              updates and the occasional honest hiring tip.
            </p>
            <a
              href={repo}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "mt-6 gap-2.5",
              })}
            >
              <GithubIcon className="size-5" />
              Follow the build on GitHub
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.title}>
                <p className="text-sm font-semibold">{column.title}</p>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="tap-target text-[15px] text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </div>

      <div className="mt-12 overflow-x-clip bg-brand py-3.5 text-white sm:mt-14">
        <div
          className="flex w-max animate-marquee hover:[animation-play-state:paused] motion-reduce:animate-none"
          style={{ animationDuration: "48s" }}
        >
          {[0, 1, 2].map((copy) => (
            <ul
              key={copy}
              aria-hidden={copy > 0 || undefined}
              className="flex shrink-0 items-center"
            >
              {ticker.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.text}
                    className="flex items-center gap-2.5 px-5 text-[13px] font-semibold tracking-[0.16em] whitespace-nowrap uppercase"
                  >
                    <Icon className="size-4" strokeWidth={2} aria-hidden />
                    {item.text}
                    <span aria-hidden className="pl-5 text-white/60">
                      &#10022;
                    </span>
                  </li>
                );
              })}
            </ul>
          ))}
        </div>
      </div>

      <div className="relative mt-4 overflow-hidden sm:mt-6">
        <p
          aria-hidden
          className="-mb-[0.22em] hidden text-gradient [mask-image:linear-gradient(to_bottom,black,transparent_85%)] text-center text-[clamp(4.5rem,15vw,17rem)] leading-none font-black tracking-tighter whitespace-nowrap opacity-20 select-none sm:block"
        >
          {siteConfig.name}
        </p>
        <div className="sm:absolute sm:inset-x-0 sm:bottom-0">
          <div className="mx-auto flex w-full max-w-[100rem] flex-col gap-3 px-5 py-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p>&copy; 2026 {siteConfig.name}. All rights reserved.</p>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <a
                href={repo}
                target="_blank"
                rel="noreferrer"
                className="tap-target transition-colors hover:text-foreground"
              >
                GitHub
              </a>
              <a
                href={`${repo}/issues`}
                target="_blank"
                rel="noreferrer"
                className="tap-target transition-colors hover:text-foreground"
              >
                Report an issue
              </a>
              <a
                href="#"
                className="tap-target inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
              >
                Back to top
                <ArrowUp className="size-4" aria-hidden />
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
