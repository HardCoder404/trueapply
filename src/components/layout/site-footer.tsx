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
      { href: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Log in" },
      { href: "/register", label: "Create account" },
      { href: "/dashboard", label: "Dashboard" },
    ],
  },
  {
    title: "Employers",
    links: [
      { href: "/register?role=recruiter", label: "Post a role" },
      { href: "/recruiter/talent", label: "Talent pool" },
      { href: "/#ecosystem", label: "Response pledge" },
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
    <footer className="border-t">
      <div className="relative mx-auto w-full max-w-[100rem] px-5 pt-12 pb-8 sm:px-8 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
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

          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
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

        <ul className="mt-14 grid gap-5 border-y border-border py-7 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((fact) => {
            const Icon = fact.icon;
            return (
              <li key={fact.text} className="flex items-center gap-3 text-sm font-medium">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                  <Icon className="size-4" strokeWidth={2} aria-hidden />
                </span>
                {fact.text}
              </li>
            );
          })}
        </ul>

        <div className="mt-7 flex flex-col gap-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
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
    </footer>
  );
}
