import { ArrowUpRight, Globe, Printer, UserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { AccountCard } from "./account-card";
import { SeekerPreferencesForm } from "./seeker-preferences-form";

export type SeekerSettingsViewProps = {
  email: string;
  emailVerified: boolean;
  handle: string | null;
  discoverable: boolean;
  emailUpdates: boolean;
  emailInvites: boolean;
};

function PageLink({
  href,
  icon: Icon,
  title,
  detail,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  detail: string;
}) {
  return (
    <li className="py-3 first:pt-0 last:pb-0">
      <Link href={href} className="group flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold transition-colors group-hover:text-primary">
            {title}
          </span>
          <span className="block truncate text-sm text-muted-foreground">{detail}</span>
        </span>
        <ArrowUpRight
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
        />
      </Link>
    </li>
  );
}

// Settings for a seeker: the choices they save on the left, the account and
// the pages those choices affect on the right. Both columns stretch to the
// same height, so neither ends early.
export function SeekerSettingsView({
  email,
  emailVerified,
  handle,
  discoverable,
  emailUpdates,
  emailInvites,
}: SeekerSettingsViewProps) {
  return (
    <div className="grid gap-5 *:min-w-0 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <SeekerPreferencesForm
          discoverable={discoverable}
          emailUpdates={emailUpdates}
          emailInvites={emailInvites}
        />
      </div>

      <div className="flex flex-col gap-5 lg:col-span-5">
        <AccountCard email={email} emailVerified={emailVerified} />

        <section
          aria-labelledby="pages-heading"
          className="flex-1 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7"
        >
          <h2 id="pages-heading" className="text-lg font-bold tracking-tight">
            Your pages
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            What these settings change, one tap away.
          </p>
          <ul className="mt-5 divide-y divide-border">
            <PageLink
              href="/seeker/profile"
              icon={UserRound}
              title="Profile"
              detail="What it says about you, and where you edit it"
            />
            {handle && (
              <>
                <PageLink
                  href={`/u/${handle}`}
                  icon={Globe}
                  title="Public portfolio"
                  detail={`/u/${handle}`}
                />
                <PageLink
                  href={`/u/${handle}/cv`}
                  icon={Printer}
                  title="Printable CV"
                  detail="Your portfolio laid out for paper or PDF"
                />
              </>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
