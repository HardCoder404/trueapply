import { ArrowUpRight, Briefcase, MessageCircle, Search } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";

const paths = [
  {
    icon: Search,
    title: "Looking for a role?",
    text: "Every listing shows the salary and its Reality Score breakdown before you apply.",
    href: "/jobs",
    cta: "Browse open roles",
  },
  {
    icon: Briefcase,
    title: "Hiring for your team?",
    text: "Post a verified role and get applicants with graded challenge scores attached.",
    href: "/register?role=recruiter",
    cta: "Post a role",
  },
  {
    icon: MessageCircle,
    title: "Not sure where to start?",
    text: "Ask the AI coach anything about applying, challenges or the Reality Score.",
    href: "/seeker/coach",
    cta: "Ask the coach",
  },
];

export function Help() {
  return (
    <section className="mx-auto w-full max-w-[100rem] px-5 pb-12 sm:px-8 sm:pb-16">
      <div className="ink-panel grid gap-12 rounded-[2.5rem] px-6 py-14 sm:px-12 sm:py-20 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-16 lg:px-16">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
            Still Have A Question?
          </h2>
          <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-white/75">
            TrueApply is built in public. Ask how the Reality Score works, report a
            listing that looks wrong or request a feature, and the answer lands on the
            project&apos;s GitHub where everyone can see it.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button asChild size="lg" className="h-12 px-9 text-[15px]">
              <a
                href="https://github.com/HardCoder404/trueapply/issues"
                target="_blank"
                rel="noreferrer"
              >
                Contact Us
              </a>
            </Button>
            <span className="text-sm text-white/60">Opens an issue on GitHub</span>
          </div>
        </div>

        <ul className="divide-y divide-white/10 border-y border-white/10">
          {paths.map((path) => {
            const Icon = path.icon;
            return (
              <li key={path.href}>
                <Link
                  href={path.href}
                  className="group flex items-center gap-4 py-6 text-white/80 transition-colors hover:text-white sm:gap-6"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5 text-white transition-colors group-hover:bg-white/10 sm:size-12">
                    <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-lg font-bold text-white">
                      {path.title}
                    </span>
                    <span className="mt-1 block text-[15px] leading-relaxed text-white/70">
                      {path.text}
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold">
                    <span className="hidden md:inline">{path.cta}</span>
                    <ArrowUpRight
                      className="size-5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden
                    />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
