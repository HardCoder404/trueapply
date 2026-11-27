import {
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  FileText,
  Globe,
  MapPin,
  Pencil,
  Plus,
  Settings,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { VerifiedTick } from "@/components/layout/verified-tick";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { seekerCompletion } from "@/features/auth/profile-completion";
import type { SeekerProfile } from "@/features/auth/types";
import { SkillScoreList } from "@/features/challenges/components/skill-score-list";
import type { SkillScore } from "@/features/challenges/types";
import { experienceLevelLabels } from "@/lib/constants";
import { cn } from "@/lib/utils";

import { CoverPicker } from "./cover-picker";

export type SeekerProfileViewProps = {
  name: string;
  handle: string | null;
  // The person's own photo. Null falls back to their initial.
  photo: string | null;
  // Their cover image. Null shows the default wash of colour.
  cover: string | null;
  verified: boolean;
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
// The card of the edit form that holds each part the completion check names.
const editCard: Record<string, string> = {
  Headline: "basics",
  Skills: "skills-roles",
  "Preferred roles": "skills-roles",
  "Experience level": "skills-roles",
  Bio: "about",
  Location: "about",
};
const link =
  "tap-target inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline";
const monthYear = new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" });

// One block of the profile under a plain heading, so the heading never looks
// like the badges inside it.
function Section({
  id,
  title,
  action,
  className,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        "rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6",
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="text-lg font-bold tracking-tight">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function EditLink({ card, label }: { card: string; label: string }) {
  return (
    <Link href={`${edit}#${card}`} aria-label={`Edit ${label}`} className={link}>
      <Pencil className="size-3.5" aria-hidden />
      Edit
    </Link>
  );
}

// What a section says while its part of the profile is still empty.
function NotYet({ card, children }: { card: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-border p-5">
      <p className="text-sm text-pretty text-muted-foreground">{children}</p>
      <Link href={`${edit}#${card}`} className={link}>
        <Plus className="size-3.5" aria-hidden />
        Add it
      </Link>
    </div>
  );
}

function Detail({
  icon: Icon,
  label,
  children,
}: {
  icon: LucideIcon;
  label: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-secondary text-muted-foreground">
        <Icon className="size-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="truncate font-medium">{children}</div>
      </div>
    </li>
  );
}

const missing = <span className="font-normal text-muted-foreground">Not added yet</span>;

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
    <li className="py-3 first:pt-0 last:pb-0">
      <p className="flex items-center gap-2 font-semibold">
        {title}
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            on ? "bg-success text-success-foreground" : "bg-secondary text-foreground"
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
// profile says on the left, how complete and how visible it is on the right.
// Every part links to the place on the edit form where it is changed.
export function SeekerProfileView({
  name,
  handle,
  photo,
  cover,
  verified,
  profile,
  scores,
  graded,
  joined,
  saved = false,
}: SeekerProfileViewProps) {
  const completion = seekerCompletion(profile);
  const discoverable = profile?.discoverable ?? true;
  const hasSkills = scores.length > 0 || (profile?.skills.length ?? 0) > 0;
  const facts = [
    {
      icon: BriefcaseBusiness,
      text: profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    },
    { icon: MapPin, text: profile?.location },
    { icon: CalendarDays, text: `Joined ${monthYear.format(joined)}` },
  ].filter((fact) => Boolean(fact.text));
  const numbers = [
    { label: "Verified skills", value: scores.length },
    { label: "Best score", value: scores.at(0)?.score ?? "—" },
    { label: "Challenges graded", value: graded },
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

      <div className="grid gap-5 *:min-w-0 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="space-y-5">
          {/* A cover with the avatar over its edge. The name sits under the
              avatar, so a long one never climbs into the cover. */}
          <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
            <div className="relative h-36 bg-[linear-gradient(115deg,#dbe4ff_0%,#e9dbff_42%,#ffd9ee_74%,#ffe7d1_100%)] sm:h-48">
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
              <p className="absolute top-4 left-5 inline-flex h-7 items-center rounded-full bg-white/85 px-3 text-xs font-semibold text-accent-foreground sm:left-8">
                Your profile
              </p>
              <CoverPicker hasCover={Boolean(cover)} />
            </div>

            <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
              <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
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
                <dl className="flex gap-6 pb-1 sm:gap-10">
                  {numbers.map((number) => (
                    <div key={number.label}>
                      <dt className="text-xs text-muted-foreground sm:text-sm">
                        {number.label}
                      </dt>
                      <dd className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
                        {number.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <h1 className="mt-4 flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                {name}
                {verified && <VerifiedTick className="size-7 sm:size-8" />}
              </h1>
              {profile?.headline ? (
                <p className="mt-1.5 text-lg text-pretty text-muted-foreground">
                  {profile.headline}
                </p>
              ) : (
                <Link href={`${edit}#basics`} className={`mt-1.5 ${link}`}>
                  <Plus className="size-3.5" aria-hidden />
                  Add a headline
                </Link>
              )}
              <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {facts.map(({ icon: Icon, text }) => (
                  <li key={text} className="inline-flex items-center gap-1.5">
                    <Icon className="size-4" aria-hidden />
                    {text}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild className="h-11 px-5 text-sm">
                  <Link href={edit}>
                    <Pencil aria-hidden />
                    Edit profile
                  </Link>
                </Button>
                {handle && (
                  <Button asChild variant="outline" className="h-11 px-5 text-sm">
                    <Link href={`/u/${handle}`}>
                      Public portfolio
                      <ArrowUpRight aria-hidden />
                    </Link>
                  </Button>
                )}
                <Button asChild variant="secondary" className="h-11 px-5 text-sm">
                  <Link href="/seeker/settings">
                    <Settings aria-hidden />
                    Settings
                  </Link>
                </Button>
              </div>
            </div>
          </section>

          <Section
            id="about-heading"
            title="About"
            action={<EditLink card="about" label="about" />}
          >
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

          <Section
            id="skills-heading"
            title="Skills"
            action={<EditLink card="skills-roles" label="skills" />}
          >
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

          <Section
            id="roles-heading"
            title="Roles you want next"
            action={<EditLink card="skills-roles" label="roles you want next" />}
          >
            {profile?.preferredRoles.length ? (
              <ul className="flex flex-wrap gap-2">
                {profile.preferredRoles.map((role) => (
                  <li key={role}>
                    <Badge variant="secondary" className="h-8 px-3 text-[13px]">
                      {role}
                    </Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <NotYet card="skills-roles">
                None picked. Companies searching the talent pool match on these.
              </NotYet>
            )}
          </Section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24">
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
                      href={`${edit}#${editCard[part] ?? "basics"}`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold transition-colors hover:border-ring/60 hover:bg-accent hover:text-accent-foreground"
                    >
                      <Plus className="size-3.5" aria-hidden />
                      {part}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section
            id="details-heading"
            title="Details"
            action={<EditLink card="skills-roles" label="details" />}
          >
            <ul className="divide-y divide-border">
              <Detail icon={BriefcaseBusiness} label="Experience">
                {profile?.experienceLevel
                  ? experienceLevelLabels[profile.experienceLevel]
                  : missing}
              </Detail>
              <Detail icon={MapPin} label="Location">
                {profile?.location ?? missing}
              </Detail>
              <Detail icon={FileText} label="Resume link">
                {profile?.resumeUrl ? (
                  <a
                    href={profile.resumeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="tap-target underline-offset-4 hover:text-primary hover:underline"
                  >
                    {host(profile.resumeUrl)}
                  </a>
                ) : (
                  missing
                )}
              </Detail>
              {handle && (
                <Detail icon={Globe} label="Public portfolio">
                  <Link
                    href={`/u/${handle}`}
                    className="tap-target underline-offset-4 hover:text-primary hover:underline"
                  >
                    /u/{handle}
                  </Link>
                </Detail>
              )}
            </ul>
          </Section>

          <Section
            id="visibility-heading"
            title="Who can see what"
            action={
              <Link href="/seeker/settings" className={link}>
                Change
              </Link>
            }
          >
            <ul className="divide-y divide-border text-sm">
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
                Anyone with the link sees your name, headline, location, experience,
                skills and bio.
              </Sight>
              <Sight title="Resume link" status="Limited">
                Only companies you applied to or whose challenge you took, after your
                verified scores.
              </Sight>
            </ul>
          </Section>
        </aside>
      </div>
    </div>
  );
}
