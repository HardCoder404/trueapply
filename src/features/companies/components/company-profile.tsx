import {
  ArrowRight,
  ArrowUpRight,
  Banknote,
  Briefcase,
  Building2,
  CalendarDays,
  Gift,
  Globe,
  MapPin,
  Plus,
  Rocket,
  Users,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { VerifiedTick } from "@/components/layout/verified-tick";
import { Button } from "@/components/ui/button";
import { RealityBadge } from "@/features/jobs/components/reality-badge";
import {
  companyKindLabels,
  employmentTypeLabels,
  fundingStageLabels,
  workplaceLabels,
} from "@/lib/constants";
import { experienceRange, formatSalaryRange, hostOf } from "@/lib/format";
import { cn } from "@/lib/utils";

import type { CompanyPageData } from "../cache";
import { companyImageUrl } from "../images";
import { CompanyLogo } from "./company-logo";

const card = "rounded-3xl border border-border bg-card p-6 shadow-soft sm:p-7";

function Heading({ icon: Icon, children }: { icon: typeof Globe; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <Icon className="size-[18px] text-primary" aria-hidden />
      {children}
    </h2>
  );
}

// An empty section on the owner's own page: a faint outline of what will sit
// there once it is filled in, and a button to fill it. The outline fills the
// card, so a tall card beside it never leaves a blank hole.
function EmptySection({
  href,
  text,
  action,
  children,
}: {
  href: string;
  text: string;
  action: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-5 flex flex-1 flex-col gap-5">
      <div aria-hidden className="flex flex-1 flex-col">
        {children}
      </div>
      <div className="flex flex-col items-start gap-3 rounded-2xl bg-secondary/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-pretty text-muted-foreground">{text}</p>
        <Button asChild size="sm" className="shrink-0">
          <Link href={href}>
            <Plus data-icon="inline-start" />
            {action}
          </Link>
        </Button>
      </div>
    </div>
  );
}

const bar = "rounded-full bg-secondary";

function GhostRounds() {
  return (
    <ol className="flex flex-1 flex-col justify-between gap-4">
      {[
        ["w-36", "w-3/5"],
        ["w-44", "w-1/2"],
        ["w-32", "w-2/3"],
        ["w-40", "w-2/5"],
      ].map(([title, detail], index) => (
        <li key={index} className="flex gap-3.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full border border-dashed border-border text-sm font-semibold text-muted-foreground/60">
            {index + 1}
          </span>
          <div className="flex-1 space-y-2 pt-1">
            <div className={cn(bar, "h-3.5", title)} />
            <div className={cn(bar, "h-2.5 opacity-70", detail)} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function GhostLines() {
  return (
    <div className="space-y-2.5">
      {["w-full", "w-11/12", "w-4/5", "w-2/3"].map((width) => (
        <div key={width} className={cn(bar, "h-3", width)} />
      ))}
    </div>
  );
}

function GhostTiles({ count, tall = false }: { count: number; tall?: boolean }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {Array.from({ length: count }, (_, index) => (
        <li
          key={index}
          className={cn(
            "space-y-2 rounded-2xl border border-dashed border-border p-4",
            tall && "space-y-2.5 p-5",
          )}
        >
          <div className={cn(bar, "h-3.5 w-2/5")} />
          <div className={cn(bar, "h-2.5 w-4/5 opacity-70")} />
          {tall && <div className={cn(bar, "h-2.5 w-3/5 opacity-70")} />}
        </li>
      ))}
    </ul>
  );
}

function GhostChips({ widths }: { widths: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {widths.map((width, index) => (
        <li
          key={index}
          className={cn(
            "h-9 grow rounded-xl border border-dashed border-border max-sm:nth-[n+5]:hidden",
            width,
          )}
        />
      ))}
    </ul>
  );
}

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

// A company's page: who they are, how they hire, what they offer, and the
// roles open right now. `editHref` is set on the recruiter's own view, which
// shows prompts for the parts still empty and leaves room for image controls.
export function CompanyProfile({
  data,
  editHref,
  coverControls,
  logoControls,
}: {
  data: CompanyPageData;
  editHref?: string;
  coverControls?: ReactNode;
  logoControls?: ReactNode;
}) {
  const { company, roles, team, record } = data;
  const cover = companyImageUrl(company.id, "cover", company.coverUpdatedAt);
  const owner = Boolean(editHref);
  const edit = editHref ?? "";

  const facts = [
    company.kind && companyKindLabels[company.kind],
    company.industry,
    company.size && `${company.size} people`,
    company.headquarters,
  ].filter((fact): fact is string => Boolean(fact));

  const details = [
    {
      icon: Globe,
      label: "Website",
      value: company.website && hostOf(company.website),
      href: company.website,
    },
    { icon: MapPin, label: "Headquarters", value: company.headquarters },
    { icon: Building2, label: "Offices", value: company.offices.join(", ") || null },
    {
      icon: CalendarDays,
      label: "Founded",
      value: company.foundedYear?.toString() ?? null,
    },
    { icon: Users, label: "Team size", value: company.size && `${company.size} people` },
    {
      icon: Rocket,
      label: "Funding",
      value: company.fundingStage && fundingStageLabels[company.fundingStage],
    },
  ];

  const links = [
    company.website && { label: "Website", href: company.website },
    company.linkedinUrl && { label: "LinkedIn", href: company.linkedinUrl },
    company.xUrl && { label: "X", href: company.xUrl },
  ].filter((link): link is { label: string; href: string } => Boolean(link));

  const stats = [
    {
      label: "Replies to applicants",
      value:
        record.responseRate == null ? "New" : `${Math.round(record.responseRate * 100)}%`,
      note:
        record.responseRate == null
          ? "Shown after three applications"
          : "answered within the promised window",
    },
    {
      label: "Open roles",
      value: String(roles.length),
      note: `${plural(record.rolesPosted, "role")} posted here`,
    },
    {
      label: "Average Reality Score",
      value: record.meanReality == null ? "—" : String(record.meanReality),
      note: "how real its open roles look",
    },
    {
      label: "Hired here",
      value: String(record.hires),
      note: "people hired through TrueApply",
    },
  ];

  const showProcess = owner || company.hiringProcess.length > 0;
  const showBenefits = owner || company.benefits.length > 0;
  const showStack = owner || company.techStack.length > 0;

  return (
    <div className="space-y-6">
      {/* The masthead: who they are on the left, their record over the cover on the right. */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="ink-panel flex flex-col rounded-3xl p-6 sm:p-8 lg:col-span-7">
          <div className="flex items-start justify-between gap-4">
            <div className="relative">
              <CompanyLogo
                company={company}
                className="size-20 rounded-2xl text-3xl ring-4 ring-white/10 sm:size-24"
              />
              {logoControls}
            </div>
            {company.verified && company.domain && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85">
                <VerifiedTick className="size-4" />
                Verified {company.domain}
              </span>
            )}
          </div>

          <h1 className="mt-8 flex flex-wrap items-center gap-x-3 text-3xl font-bold tracking-tight sm:text-[2.6rem] sm:leading-tight">
            <span className="text-gradient">{company.name}</span>
          </h1>
          {company.tagline ? (
            <p className="mt-2 max-w-xl text-lg text-white/75">{company.tagline}</p>
          ) : (
            owner && (
              <Link
                href={edit}
                className="mt-2 text-sm text-white/55 underline-offset-4 hover:underline"
              >
                Add a one-line tagline
              </Link>
            )
          )}

          {facts.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-white/80">
              {facts.map((fact) => (
                <li key={fact} className="rounded-full bg-white/10 px-3 py-1.5">
                  {fact}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-auto flex flex-wrap gap-2.5 pt-7">
            <a
              href="#open-roles"
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-white/90"
            >
              {roles.length ? `See ${plural(roles.length, "open role")}` : "Open roles"}
              <ArrowRight className="size-4" aria-hidden />
            </a>
            {links.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-1 rounded-full border border-white/20 px-4 text-sm font-semibold transition-colors hover:bg-white/10"
              >
                {link.label}
                <ArrowUpRight className="size-3.5" aria-hidden />
              </a>
            ))}
          </div>
        </div>

        <div
          className={cn(
            "relative flex min-h-80 flex-col justify-end overflow-hidden rounded-3xl lg:col-span-5",
            !cover && "bg-[linear-gradient(135deg,#dbe4ff,#e9dbff_55%,#ffd9ee)]",
          )}
        >
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element -- a same-origin image, already sized
            <img src={cover} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          {coverControls}
          <dl className="relative m-3 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-border/60 shadow-soft backdrop-blur-md sm:m-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-card/90 p-4">
                <dt className="text-xs font-medium text-muted-foreground">
                  {stat.label}
                </dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight">{stat.value}</dd>
                <dd className="mt-0.5 text-xs leading-snug text-muted-foreground">
                  {stat.note}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Who they are, beside the facts at a glance. */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className={cn(card, "flex flex-col lg:col-span-8")}>
          <Heading icon={Building2}>About {company.name}</Heading>
          {company.about ? (
            <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-line text-foreground/80">
              {company.about}
            </p>
          ) : owner ? (
            <EmptySection
              href={edit}
              action="Write it"
              text="Say what the company does, in two or three plain lines."
            >
              <GhostLines />
            </EmptySection>
          ) : (
            <p className="mt-4 text-sm text-muted-foreground">
              {company.name} has not written about itself yet.
            </p>
          )}

          {company.values.length > 0 ? (
            <>
              <h3 className="mt-7 text-sm font-semibold">What we value</h3>
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {company.values.map((value) => (
                  <li
                    key={value.title}
                    className="rounded-2xl bg-secondary/70 p-4 sm:odd:last:col-span-2"
                  >
                    <p className="font-semibold">{value.title}</p>
                    {value.detail && (
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {value.detail}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            owner && (
              <EmptySection
                href={edit}
                action="Add values"
                text="Up to four values your team works by."
              >
                <GhostTiles count={2} />
              </EmptySection>
            )
          )}
        </div>

        <div className={cn(card, "flex flex-col lg:col-span-4")}>
          <Heading icon={Briefcase}>At a glance</Heading>
          {/* The rows spread over the card's height, so a long About beside it
              leaves no empty foot. */}
          <dl className="mt-4 flex flex-1 flex-col justify-between divide-y divide-border">
            {details.map(({ icon: Icon, label, value, href }) => (
              <div
                key={label}
                className="flex items-start gap-3 py-3 first:pt-0 last:pb-0"
              >
                <Icon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <dt className="w-28 shrink-0 text-sm text-muted-foreground">{label}</dt>
                <dd className="min-w-0 text-sm font-medium break-words">
                  {value ? (
                    href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline-offset-4 hover:underline"
                      >
                        {value}
                      </a>
                    ) : (
                      value
                    )
                  ) : (
                    <span className="font-normal text-muted-foreground">Not shared</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* The roles open right now. */}
      <section id="open-roles" className={cn(card, "scroll-mt-24")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Heading icon={Briefcase}>Open roles</Heading>
          <p className="text-sm text-muted-foreground">
            {roles.length
              ? plural(roles.length, "role") + " taking applications"
              : "None right now"}
          </p>
        </div>
        {roles.length ? (
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {roles.map((role) => (
              <li key={role.id} className="md:odd:last:col-span-2">
                <Link
                  href={`/jobs/${role.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-border p-4 transition-colors hover:border-primary/40 hover:bg-accent/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {role.department && (
                        <p className="text-xs font-medium text-muted-foreground">
                          {role.department}
                        </p>
                      )}
                      <p className="font-semibold group-hover:text-primary">
                        {role.title}
                      </p>
                    </div>
                    <RealityBadge score={role.realityScore} className="shrink-0" />
                  </div>
                  <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5" aria-hidden />
                      {role.location} · {workplaceLabels[role.workplace]}
                    </span>
                    <span>{employmentTypeLabels[role.employmentType]}</span>
                    <span>{experienceRange(role.experienceMin, role.experienceMax)}</span>
                  </p>
                  <p className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-medium">
                    <Banknote className="size-4 text-muted-foreground" aria-hidden />
                    {formatSalaryRange(role.salaryMin, role.salaryMax)} a year
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : owner ? (
          <EmptySection
            href="/recruiter/jobs/new"
            action="Post a role"
            text="A role shows up here the moment it opens."
          >
            <GhostTiles count={2} tall />
          </EmptySection>
        ) : (
          <p className="mt-4 rounded-2xl bg-secondary/70 p-5 text-sm text-muted-foreground">
            {company.name} has no roles open right now. Their past record stays above.
          </p>
        )}
      </section>

      {/* How they hire, beside what they offer. */}
      {/* How they hire, beside what they offer and who is hiring. */}
      <section className="grid gap-4 lg:grid-cols-12">
        {showProcess && (
          <div className={cn(card, "flex flex-col lg:col-span-7")}>
            <Heading icon={ArrowRight}>How we hire</Heading>
            {company.hiringProcess.length ? (
              <ol className="mt-5 space-y-4">
                {company.hiringProcess.map((round, index) => (
                  <li key={round.title} className="flex gap-3.5">
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                      {index + 1}
                    </span>
                    <div className="pt-1">
                      <p className="font-semibold">{round.title}</p>
                      {round.detail && (
                        <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                          {round.detail}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptySection
                href={edit}
                action="Add your rounds"
                text="List each round, first call to offer, so candidates know what is coming."
              >
                <GhostRounds />
              </EmptySection>
            )}
          </div>
        )}

        {/* The perks and the team share a column; the team card takes the
            rest of the height the rounds beside them set. */}
        <div
          className={cn(
            "flex flex-col gap-4",
            showProcess ? "lg:col-span-5" : "lg:col-span-12",
          )}
        >
          {showBenefits && (
            <div className={cn(card, "flex flex-col")}>
              <Heading icon={Gift}>Benefits and perks</Heading>
              {company.benefits.length ? (
                <ul className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {company.benefits.map((benefit) => (
                    <li
                      key={benefit}
                      className="flex items-center gap-2.5 rounded-2xl bg-secondary/70 px-3.5 py-3 text-sm font-medium"
                    >
                      <span
                        aria-hidden
                        className="size-2 shrink-0 rounded-full bg-brand"
                      />
                      {benefit}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptySection
                  href={edit}
                  action="Add perks"
                  text="The perks that come with a job here."
                >
                  <GhostChips widths={["w-28", "w-36", "w-24", "w-32"]} />
                </EmptySection>
              )}
            </div>
          )}
          <div className={cn(card, "flex flex-1 flex-col")}>
            <Heading icon={Users}>Hiring team</Heading>
            <ul className="mt-5 space-y-3">
              {team.map((member) => (
                <li key={member.id} className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-foreground"
                  >
                    {member.name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part.charAt(0).toUpperCase())
                      .join("")}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{member.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {member.jobTitle ?? "Recruiter"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            {company.domain && (
              <p className="mt-auto pt-5 text-xs leading-relaxed text-muted-foreground">
                Colleagues who sign up with an @{company.domain} email join this team.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* The tools they build with, across the page. */}
      {showStack && (
        <section className={card}>
          <Heading icon={Wrench}>Tech stack</Heading>
          {company.techStack.length ? (
            <ul className="mt-5 flex flex-wrap gap-2">
              {company.techStack.map((tool) => (
                <li
                  key={tool}
                  className="rounded-xl border border-border px-3 py-1.5 text-sm font-medium"
                >
                  {tool}
                </li>
              ))}
            </ul>
          ) : (
            <EmptySection
              href={edit}
              action="Add your stack"
              text="The languages and tools the team works in."
            >
              <GhostChips
                widths={["w-24", "w-20", "w-28", "w-16", "w-24", "w-20", "w-28"]}
              />
            </EmptySection>
          )}
        </section>
      )}
    </div>
  );
}
