import { ArrowUp, ArrowUpRight, Clock, Gauge, IndianRupee, Sparkles } from "lucide-react";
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

// The rules the product runs on, restated once more where people look for the fine print.
const facts = [
  { icon: IndianRupee, text: "Salary shown on every listing" },
  { icon: Gauge, text: "Reality Score on every role" },
  { icon: Clock, text: "Seven-day reply window" },
  { icon: Sparkles, text: "Free for job seekers" },
];

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t">
      <div className="mx-auto w-full max-w-[100rem] px-5 pt-12 sm:px-8 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
          <div>
            <Wordmark />
            <h2 className="mt-7 text-2xl font-bold tracking-tight text-balance sm:text-3xl">
              Stay connected with {siteConfig.name}
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              {siteConfig.name} is built in public. Follow the repository to catch new
              verified roles, product updates and the occasional honest hiring tip.
            </p>
            <a
              href={repo}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "lg",
                className: "mt-7 gap-2.5",
              })}
            >
              <GithubIcon className="size-5" />
              Follow the build on GitHub
              <ArrowUpRight className="size-4" aria-hidden />
            </a>
          </div>

          <div>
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

            <ul className="mt-10 grid gap-x-8 gap-y-4 border-t border-border pt-8 sm:grid-cols-2">
              {facts.map((fact) => {
                const Icon = fact.icon;
                return (
                  <li
                    key={fact.text}
                    className="flex items-center gap-3 text-sm font-medium"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                      <Icon className="size-4" strokeWidth={2} aria-hidden />
                    </span>
                    {fact.text}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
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

      <p
        aria-hidden
        className="mt-6 -mb-[0.22em] text-gradient [mask-image:linear-gradient(to_bottom,black,transparent_85%)] text-center text-[clamp(4.5rem,15vw,17rem)] leading-none font-black tracking-tighter whitespace-nowrap opacity-20 select-none"
      >
        {siteConfig.name}
      </p>
    </footer>
  );
}
