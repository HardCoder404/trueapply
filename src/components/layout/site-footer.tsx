import Link from "next/link";

import { GithubIcon } from "@/components/decor/github-icon";
import { WaveArt } from "@/components/decor/wave-art";
import { siteConfig } from "@/lib/constants";

import { Wordmark } from "./wordmark";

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

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden border-t">
      <WaveArt
        variant="corner"
        sizes="24rem"
        className="absolute -bottom-12 -left-12 w-[18rem] sm:w-[24rem]"
      />
      <div className="relative mx-auto w-full max-w-[100rem] px-5 pt-12 pb-10 sm:px-8 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div>
            <Wordmark />
            <h2 className="mt-8 text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
              Stay Connected
              <br />
              With {siteConfig.name}
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Follow the build on GitHub to never miss a new verified role, a product
              update, or an honest hiring tip.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <a
                href="https://github.com/HardCoder404/trueapply"
                target="_blank"
                rel="noreferrer"
                aria-label="TrueApply on GitHub"
                className="grid size-11 place-items-center rounded-full border border-border bg-card transition-colors hover:bg-secondary"
              >
                <GithubIcon className="size-5" />
              </a>
            </div>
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

        <p className="mt-12 border-t border-border pt-6 text-sm text-muted-foreground">
          Copyrights 2026 {siteConfig.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
