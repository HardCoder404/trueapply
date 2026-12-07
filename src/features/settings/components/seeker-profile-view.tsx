import {
  ArrowUpRight,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Check,
  FileText,
  GraduationCap,
  Hourglass,
  Laptop,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Printer,
  Settings,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { NotVerifiedYet, VerifiedTick } from "@/components/layout/verified-tick";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VerifiedText } from "@/components/verified-text";
import { seekerCompletion } from "@/features/auth/profile-completion";
import type { SeekerProfile } from "@/features/auth/types";
import type { VerificationGap } from "@/features/auth/verified";
import { SkillScoreList } from "@/features/challenges/components/skill-score-list";
import type { SkillScore } from "@/features/challenges/types";
import { CompanyMark } from "@/features/jobs/components/company-mark";
import { OrgLogo } from "./background/org-logo";
import { experienceLevelLabels, noticeSummary, workModeLabels } from "@/lib/constants";
import { formatLakhs } from "@/lib/format";
import { cn } from "@/lib/utils";

import {
  currentJob,
  formatSpan,
  newestFirst,
  totalExperienceMonths,
} from "../background";
import { profileLinks } from "../links";
import { gapHref, partHref } from "../profile-sections";
import {
  BackgroundStarters,
  EducationSection,
  ExperienceSection,
  ProjectsSection,
} from "./background/background-sections";
import { CoverPicker } from "./cover-picker";

export type SeekerProfileViewProps = {
  userId: string;
  name: string;
  handle: string | null;
  // The person's own photo. Null falls back to their initial.
  photo: string | null;
  // Their cover image. Null shows the default wash of colour.
  cover: string | null;
  // Their live sign-in address, and whether it was proved.
  email: string;
  emailVerified: boolean;
  // What still stands between them and the blue tick. Empty means verified.
  gaps: VerificationGap[];
  profile: SeekerProfile | null;
  // Best first.
  scores: SkillScore[];
  // How many of their challenge attempts have a score.
  graded: number;
  joined: Date;
  // True right after a save, to say so once.
  saved?: boolean;
};

const edit = "/seeker/profile/edit";
const link =
  "tap-target inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline";
const monthYear = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });

// One block of the profile under a plain heading, so the heading never looks
// like the badges inside it.
function PrivateTag() {
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-secondary px-2.5 text-xs font-semibold text-muted-foreground">
      <Lock className="size-3" aria-hidden />
      Private
    </span>
  );
}

function Section({
  id,
  title,
  action,
  locked = false,
  grow = false,
  className,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  // Nothing in it reaches the public portfolio.
  locked?: boolean;
  // Takes the rest of its column, so a short column ends level with the other.
  grow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6",
        grow && "flex flex-1 flex-col",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 id={id} className="text-lg font-bold tracking-tight">
            {title}
          </h2>
          {locked && <PrivateTag />}
        </div>
        {action}
      </div>
      <div className={cn("mt-4", grow && "flex flex-1 flex-col")}>{children}</div>
    </section>
  );
}

// What a section says while its part of the profile is still empty.
function NotYet({
  card,
  className,
  children,
}: {
  card: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border p-5",
        className,
      )}
    >
      <p className="text-sm text-pretty text-muted-foreground">{children}</p>
      <Link href={`${edit}#${card}`} className={link}>
        <Plus className="size-3.5" aria-hidden />
        Add it
      </Link>
    </div>
  );
}

// The sign-in email, with the green mark once it was proved.
function Checked({ verified, children }: { verified: boolean; children: ReactNode }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="truncate">{children}</span>
      {verified && <VerifiedText />}
    </span>
  );
}

function Detail({
  icon: Icon,
  label,
  locked = false,
  children,
}: {
  icon: LucideIcon;
  label: string;
  locked?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
          {label}
          {locked && (
            <>
              <Lock className="ml-0.5 size-3" aria-hidden />
              <span className="sr-only">(private)</span>
            </>
          )}
        </p>
        <div className="truncate font-medium">{children}</div>
      </div>
    </li>
  );
}

const missing = <span className="font-normal text-muted-foreground">Not added yet</span>;
const tile =
  "group flex min-h-18 items-center gap-3 rounded-2xl border border-border p-4 transition-colors hover:border-ring/60 hover:bg-accent/40";

// One part of the visibility summary: what it is and who sees it.
function Sight({
  title,
  status,
  on = false,
  children,
}: {
  title: string;
  status: string;
  on?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="rounded-2xl bg-secondary/60 p-4">
      <p className="flex flex-wrap items-center gap-2 font-semibold">
        {title}
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            on ? "bg-success text-success-foreground" : "bg-card text-foreground"
          }`}
        >
          {status}
        </span>
      </p>
      <p className="mt-1 text-pretty text-muted-foreground">{children}</p>
    </li>
  );
}

// A link's host is enough to recognise it by; the address itself can be long.
function host(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// The seeker's profile as it stands, read-only: the header and what the
// profile says on the left, how complete, how reachable and how visible it is
// on the right. Every part links to the place on the edit form where it is
// changed.
export function SeekerProfileView({
  userId,
  name,
  handle,
  photo,
  cover,
  email,
  emailVerified,
  gaps,
  profile,
  scores,
  graded,
  joined,
  saved = false,
}: SeekerProfileViewProps) {
  const completion = seekerCompletion(profile);
  const discoverable = profile?.discoverable ?? true;
  const hasSkills = scores.length > 0 || (profile?.skills.length ?? 0) > 0;
  const experience = profile?.experience ?? [];
  const education = profile?.education ?? [];
  const projects = profile?.projects ?? [];
  const job = currentJob(experience);
  const school = newestFirst(education)[0] ?? null;
  const worked = totalExperienceMonths(experience);
  const facts = [
    // The current job below says this already, with the company.
    { icon: Building2, text: job ? null : profile?.currentPosition },
    {
      icon: BriefcaseBusiness,
      text: profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    },
    { icon: MapPin, text: profile?.location },
    { icon: CalendarDays, text: `Joined ${monthYear.format(joined)}` },
  ].filter((fact) => Boolean(fact.text));
  const links = profileLinks(profile);
  const numbers = [
    { label: "Verified skills", value: scores.length },
    { label: "Best score", value: scores.at(0)?.score ?? "—" },
    { label: "Challenges graded", value: graded },
    {
      label: "Work experience",
      // Keeps each number with its unit, so a wrap falls between "2 yrs" and "1 mo".
      value: worked ? formatSpan(worked).replace(/ (?=yrs?|mos?)/g, "\u00a0") : "—",
    },
  ];
  return (
    <div className="space-y-5">
      {saved && (
        <p
          role="status"
          className="inline-flex min-h-9 items-center gap-2 rounded-full bg-success px-4 text-sm font-medium text-success-foreground"
        >
          <Check className="size-4" aria-hidden />
          Profile saved.
        </p>
      )}

      {/* The profile itself in a main column of a readable width, and its
          status, details and contact in a rail beside it. Neither column
          stretches a card to meet the other: a long work history should
          not leave a card on the right blank inside. When the main column is
          the longer one, the rail rides down with the scroll and settles at
          its foot, so no screenful shows a bare strip beside it. */}
      <div className="grid gap-5 *:min-w-0 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-5">
          {/* A cover with the avatar over its edge. The name sits under the
              avatar, so a long one never climbs into the cover. */}
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            <div className="relative h-40 bg-[linear-gradient(115deg,#dbe4ff_0%,#e9dbff_42%,#ffd9ee_74%,#ffe7d1_100%)] sm:h-56 xl:h-64">
              {cover && (
                <Image
                  src={cover}
                  alt=""
                  fill
                  unoptimized
                  priority
                  sizes="(min-width: 1024px) 60rem, 100vw"
                  className="object-cover"
                />
              )}
              <CoverPicker hasCover={Boolean(cover)} />
            </div>

            <div className="px-5 pb-6 sm:px-8 sm:pb-7">
              <div className="flex items-end justify-between gap-6">
                <span className="relative -mt-14 grid size-28 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-4xl font-bold text-white shadow-soft ring-4 ring-card sm:-mt-16 sm:size-32">
                  {photo ? (
                    <Image
                      src={photo}
                      alt=""
                      fill
                      sizes="128px"
                      className="object-cover"
                    />
                  ) : (
                    name.trim().charAt(0).toUpperCase()
                  )}
                </span>
                {/* Plain icons in the corner, the way LinkedIn marks its own
                    edit pencil, so the card isn't crowded with buttons. */}
                <div className="-mr-2 flex items-center gap-1 self-start pt-3">
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="size-10 text-muted-foreground hover:text-foreground"
                    title="Edit profile"
                  >
                    <Link href={edit} aria-label="Edit profile">
                      <Pencil className="size-5" aria-hidden />
                    </Link>
                  </Button>
                  <Button
                    asChild
                    variant="ghost"
                    size="icon"
                    className="size-10 text-muted-foreground hover:text-foreground"
                    title="Settings"
                  >
                    <Link href="/seeker/settings" aria-label="Settings">
                      <Settings className="size-5" aria-hidden />
                    </Link>
                  </Button>
                </div>
              </div>

              {/* Who they are on the left; where they work and studied stacked on
                  the right, the way LinkedIn sets out a profile's top card. */}
              <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_auto] xl:gap-x-10">
                <div className="min-w-0 xl:col-start-1">
                  <h1 className="mt-4 flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                    {name}
                    {gaps.length ? (
                      <NotVerifiedYet
                        gaps={gaps}
                        href={gapHref(gaps[0], completion.missing)}
                        className="size-5 sm:size-6"
                      />
                    ) : (
                      <VerifiedTick className="size-7 sm:size-8" />
                    )}
                  </h1>
                  {profile?.headline ? (
                    <p className="mt-1 text-lg text-pretty text-muted-foreground">
                      {profile.headline}
                    </p>
                  ) : (
                    <Link href={`${edit}#basics`} className={`mt-1.5 ${link}`}>
                      <Plus className="size-3.5" aria-hidden />
                      Add a headline
                    </Link>
                  )}
                </div>
                {(job || school) && (
                  <ul className="mt-4 flex flex-col gap-3 text-sm xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mt-5 xl:w-64">
                    {job && (
                      <li className="flex min-w-0 items-center gap-2.5">
                        <OrgLogo domain={job.domain} className="size-10 rounded-xl">
                          <CompanyMark
                            name={job.company}
                            shape="tile"
                            className="size-10 rounded-xl text-base"
                          />
                        </OrgLogo>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">
                            {job.company}
                          </span>
                          <span className="block truncate text-muted-foreground">
                            {job.title}
                          </span>
                        </span>
                      </li>
                    )}
                    {school && (
                      <li className="flex min-w-0 items-center gap-2.5">
                        <OrgLogo domain={school.domain} className="size-10 rounded-xl">
                          <span
                            aria-hidden
                            className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground"
                          >
                            <GraduationCap className="size-4" />
                          </span>
                        </OrgLogo>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold">
                            {school.school}
                          </span>
                          <span className="block truncate text-muted-foreground">
                            {[school.degree, school.field].filter(Boolean).join(", ")}
                          </span>
                        </span>
                      </li>
                    )}
                  </ul>
                )}
                <div className="min-w-0 xl:col-start-1">
                  <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground xl:col-start-1">
                    {facts.map(({ icon: Icon, text }) => (
                      <li key={text} className="inline-flex items-center gap-1.5">
                        <Icon className="size-4 shrink-0" aria-hidden />
                        {text}
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1.5">
                    {handle && (
                      <li className="flex">
                        <Link href={`/u/${handle}`} className={link}>
                          Public portfolio
                          <ArrowUpRight className="size-3.5" aria-hidden />
                        </Link>
                      </li>
                    )}
                    {links.map((item) => (
                      <li key={item.label} className="flex">
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noreferrer"
                          className={link}
                        >
                          {item.label}
                          <ArrowUpRight className="size-3.5" aria-hidden />
                          <span className="sr-only">(opens in a new tab)</span>
                        </a>
                      </li>
                    ))}
                    {links.length > 0 && !profile?.githubUrl && (
                      <li className="flex">
                        <Link href={`${edit}#links`} className={link}>
                          <Plus className="size-3.5" aria-hidden />
                          Add GitHub
                        </Link>
                      </li>
                    )}
                    {links.length === 0 && (
                      <li className="flex">
                        <Link href={`${edit}#links`} className={link}>
                          <Plus className="size-3.5" aria-hidden />
                          Add your GitHub, LinkedIn, X or website
                        </Link>
                      </li>
                    )}
                  </ul>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-2 gap-y-5 border-t border-border pt-5 sm:grid-cols-4">
                {numbers.map((number, index) => (
                  <div
                    key={number.label}
                    className={cn(
                      "flex min-w-0 flex-col-reverse justify-end px-3 sm:px-6",
                      index === 0 ? "pl-0 sm:pl-0" : "border-l border-border",
                      // Two to a row on phones: the third starts a new row.
                      index === 2 && "max-sm:border-l-0 max-sm:pl-0",
                    )}
                  >
                    <dt className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                      {number.label}
                    </dt>
                    <dd className="text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                      {number.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>

          <Section id="about-heading" title="About">
            {profile?.bio ? (
              <p className="text-[15px] leading-relaxed whitespace-pre-line">
                {profile.bio}
              </p>
            ) : (
              <NotYet card="about">
                Nothing here yet. A few lines on what you build and what you want next.
              </NotYet>
            )}
          </Section>

          {experience.length > 0 && <ExperienceSection entries={experience} editable />}
          {education.length > 0 && <EducationSection entries={education} editable />}
          {projects.length > 0 && (
            <ProjectsSection entries={projects} userId={userId} editable />
          )}
          <BackgroundStarters
            kinds={[
              !experience.length && ("experience" as const),
              !education.length && ("education" as const),
              !projects.length && ("projects" as const),
            ].filter((kind) => kind !== false)}
          />

          <Section id="skills-heading" title="Skills">
            {hasSkills ? (
              <>
                <SkillScoreList scores={scores} claimed={profile?.skills ?? []} />
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  Filled badges are graded work samples. Outlined ones are your own
                  claims, until a graded challenge verifies them.
                </p>
              </>
            ) : (
              <NotYet card="skills-roles">
                No skills yet. List the ones you claim, then let a graded challenge turn
                each into a score.
              </NotYet>
            )}
          </Section>

          {/* The last card runs to the foot of the column, so a new profile
              with a long sidebar beside it leaves no gap under the cards. */}
          <Section id="roles-heading" title="Roles you want next" grow>
            {profile?.preferredRoles.length ? (
              <>
                <ul className="flex flex-wrap gap-2">
                  {profile.preferredRoles.map((role) => (
                    <li key={role}>
                      <Badge variant="secondary" className="h-8 px-3 text-[13px]">
                        {role}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <p className="mt-auto pt-4 text-xs leading-relaxed text-muted-foreground">
                  Companies searching the talent pool match on these.
                </p>
              </>
            ) : (
              <NotYet card="skills-roles" className="flex-1 justify-center">
                None picked. Companies searching the talent pool match on these.
              </NotYet>
            )}
          </Section>
        </div>

        <aside className="flex flex-col gap-5 lg:sticky lg:bottom-5 lg:self-end">
          <Section id="strength-heading" title="Profile strength">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <p className="text-muted-foreground">
                {completion.missing.length
                  ? `${completion.missing.length} still to add`
                  : "Every part is filled in"}
              </p>
              <p className="text-2xl font-bold tracking-tight tabular-nums">
                {completion.percent}%
              </p>
            </div>
            <div
              aria-hidden
              className="mt-2 h-2 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-brand motion-safe:animate-grow"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
            {completion.missing.length > 0 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {completion.missing.map((part) => (
                  <li key={part}>
                    <Link
                      href={partHref(part)}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold transition-colors hover:border-ring/60 hover:bg-accent hover:text-accent-foreground"
                    >
                      <Plus className="size-3.5" aria-hidden />
                      {part}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div
              className={cn(
                "mt-5 flex gap-3 rounded-2xl p-4 text-sm",
                gaps.length ? "bg-warning/70" : "bg-[#e8f4fe]",
              )}
            >
              {gaps.length ? (
                <NotVerifiedYet
                  gaps={gaps}
                  href={gapHref(gaps[0], completion.missing)}
                  className="size-5"
                />
              ) : (
                <VerifiedTick className="size-5" />
              )}
              <p className="min-w-0 text-pretty">
                {gaps.length ? (
                  <>
                    <span className="font-semibold">No blue tick yet.</span> Still to do:{" "}
                    {gaps.map((gap) => gap.label).join(", ")}.
                  </>
                ) : (
                  <>
                    <span className="font-semibold">Verified.</span> The blue tick shows
                    beside your name on your portfolio and to companies.
                  </>
                )}
              </p>
            </div>
          </Section>

          <Section id="details-heading" title="Details">
            <ul className="divide-y divide-border">
              <Detail icon={BriefcaseBusiness} label="Experience">
                {profile?.experienceLevel
                  ? experienceLevelLabels[profile.experienceLevel]
                  : missing}
              </Detail>
              <Detail icon={Hourglass} label="Notice period">
                {profile?.noticePeriod ? noticeSummary(profile.noticePeriod) : missing}
              </Detail>
              <Detail icon={Laptop} label="Work preference">
                {profile?.workMode ? workModeLabels[profile.workMode] : missing}
              </Detail>

              <Detail icon={MapPin} label="Current city">
                {profile?.location ?? missing}
              </Detail>
              <Detail icon={Wallet} label="Current CTC" locked>
                {profile?.currentCtc
                  ? `${formatLakhs(profile.currentCtc)} a year`
                  : missing}
              </Detail>
              <Detail icon={TrendingUp} label="Expected CTC" locked>
                {profile?.expectedCtc
                  ? `${formatLakhs(profile.expectedCtc)} a year`
                  : missing}
              </Detail>
            </ul>
          </Section>

          <Section id="contact-heading" title="Contact" locked>
            <p className="text-sm text-pretty text-muted-foreground">
              What a company you applied to, or whose challenge you took, can use to reach
              you.
            </p>
            <ul className="mt-4 divide-y divide-border">
              <Detail
                icon={Mail}
                label={profile?.shareEmail ? "Email, shared" : "Email, not shared"}
              >
                <Checked verified={emailVerified}>{email}</Checked>
              </Detail>
              <Detail icon={Phone} label="Phone number">
                {profile?.phone ?? missing}
              </Detail>
              <Detail icon={MessageCircle} label="WhatsApp">
                {profile?.phone && profile.whatsapp ? (
                  "On this number"
                ) : (
                  <span className="font-normal text-muted-foreground">Off</span>
                )}
              </Detail>
            </ul>
          </Section>

          <Section id="resume-heading" title="Resume" locked>
            <ul className="grid gap-3">
              <li>
                {profile?.resumeUrl ? (
                  <a
                    href={profile.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={tile}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                      <FileText className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Your resume</span>
                      <span className="block truncate text-sm text-muted-foreground">
                        {host(profile.resumeUrl)}
                      </span>
                    </span>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                  </a>
                ) : (
                  <Link href={`${edit}#resume`} className={`${tile} border-dashed`}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                      <Plus className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Link your resume</span>
                      <span className="block text-sm text-pretty text-muted-foreground">
                        A Drive, Dropbox or site link
                      </span>
                    </span>
                  </Link>
                )}
              </li>
              {handle && (
                <li>
                  <Link href={`/u/${handle}/cv`} className={tile}>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
                      <Printer className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Printable CV</span>
                      <span className="block text-sm text-pretty text-muted-foreground">
                        Built from this profile
                      </span>
                    </span>
                    <ArrowUpRight
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                  </Link>
                </li>
              )}
              <li className="px-1 text-sm leading-relaxed text-pretty text-muted-foreground">
                Companies see your resume only after you apply to their role or take their
                challenge. The CV is public, like your portfolio.
              </li>
            </ul>
          </Section>
        </aside>
      </div>

      <Section
        id="visibility-heading"
        title="Who can see what"
        action={
          <Link href="/seeker/settings" className={link}>
            Change
          </Link>
        }
      >
        <ul className="grid gap-3 text-sm md:grid-cols-3">
          <Sight
            title="Talent pool"
            status={discoverable ? "Visible" : "Hidden"}
            on={discoverable}
          >
            {discoverable
              ? "Companies see your verified scores, level and preferred roles. Your name stays hidden until you accept an invitation."
              : "You are hidden, so no company can find you or invite you."}
          </Sight>
          <Sight title="Portfolio page" status="Public">
            Anyone with the link sees your photo, cover, name, headline, current position,
            location, experience, availability, skills, bio, links, and your roles,
            education and projects.
          </Sight>
          <Sight title="Contact, resume and CTC" status="Limited">
            Only companies you applied to or whose challenge you took. Your email only if
            you share it.
          </Sight>
        </ul>
      </Section>
    </div>
  );
}
