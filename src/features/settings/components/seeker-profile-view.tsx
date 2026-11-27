import {
  ArrowUpRight,
  BriefcaseBusiness,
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

import { ChartPanel } from "@/components/charts/chart-panel";
import { VerifiedTick } from "@/components/layout/verified-tick";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { seekerCompletion } from "@/features/auth/profile-completion";
import type { SeekerProfile } from "@/features/auth/types";
import { SkillScoreList } from "@/features/challenges/components/skill-score-list";
import type { SkillScore } from "@/features/challenges/types";
import { experienceLevelLabels } from "@/lib/constants";

export type SeekerProfileViewProps = {
  name: string;
  handle: string | null;
  // The person's own photo. Null falls back to their initial.
  photo: string | null;
  verified: boolean;
  profile: SeekerProfile | null;
  // Best first.
  scores: SkillScore[];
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

function EditLink({ card, label }: { card: string; label: string }) {
  return (
    <Link href={`${edit}#${card}`} aria-label={`Edit ${label}`} className={link}>
      <Pencil className="size-3.5" aria-hidden />
      Edit
    </Link>
  );
}

// What a panel says while its part of the profile is still empty.
function NotYet({ card, children }: { card: string; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-start justify-center gap-3 rounded-2xl border border-dashed border-border p-5">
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
    <li>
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

// The seeker's profile as it stands, read-only. Every part links to the place
// on the edit form where it is changed.
export function SeekerProfileView({
  name,
  handle,
  photo,
  verified,
  profile,
  scores,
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
  ].filter((fact) => Boolean(fact.text));

  return (
    <div className="space-y-4 lg:space-y-5">
      {saved && (
        <p
          role="status"
          className="inline-flex min-h-9 items-center gap-2 rounded-full bg-success px-4 text-sm font-medium text-success-foreground"
        >
          <Check className="size-4" aria-hidden />
          Profile saved.
        </p>
      )}

      {/* A cover with the avatar over its edge. On a phone the name sits under
          the avatar, so a long one never climbs into the cover. */}
      <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
        <div className="relative h-28 bg-[linear-gradient(115deg,#dbe4ff_0%,#e9dbff_42%,#ffd9ee_74%,#ffe7d1_100%)] sm:h-36">
          <p className="absolute top-4 left-5 inline-flex h-7 items-center rounded-full bg-white/75 px-3 text-xs font-semibold text-accent-foreground sm:left-8">
            Your profile
          </p>
        </div>

        <div className="relative px-5 pb-6 sm:px-8 sm:pb-8">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5">
            <div className="-mt-12 flex min-w-0 flex-col gap-3 sm:-mt-14 sm:flex-row sm:items-end sm:gap-5">
              <span className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-full bg-brand text-3xl font-bold text-white shadow-soft ring-4 ring-card sm:size-28 sm:text-4xl">
                {photo ? (
                  <Image src={photo} alt="" fill sizes="112px" className="object-cover" />
                ) : (
                  name.trim().charAt(0).toUpperCase()
                )}
              </span>
              <h1 className="flex min-w-0 flex-wrap items-center gap-x-2.5 pb-1 text-3xl font-bold tracking-tight sm:text-4xl">
                {name}
                {verified && <VerifiedTick className="size-7 sm:size-8" />}
              </h1>
            </div>

            <div className="flex flex-wrap gap-3">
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

          {profile?.headline ? (
            <p className="mt-5 text-lg text-pretty text-muted-foreground">
              {profile.headline}
            </p>
          ) : (
            <Link href={`${edit}#basics`} className={`mt-5 ${link}`}>
              <Plus className="size-3.5" aria-hidden />
              Add a headline
            </Link>
          )}
          {facts.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {facts.map(({ icon: Icon, text }) => (
                <li key={text} className="inline-flex items-center gap-1.5">
                  <Icon className="size-4" aria-hidden />
                  {text}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 grid gap-4 border-t border-border pt-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10">
            <div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <h2 className="font-semibold">Profile strength</h2>
                <p className="font-bold tabular-nums">
                  {completion.percent}%
                  <span className="font-normal text-muted-foreground"> complete</span>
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
            </div>
            {completion.missing.length ? (
              <ul className="flex flex-wrap items-center gap-2">
                <li className="text-sm text-muted-foreground">Still to add</li>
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
            ) : (
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-success-foreground">
                <Check className="size-4" aria-hidden />
                Every part is filled in.
              </p>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-12 lg:gap-5">
        <ChartPanel
          id="about-heading"
          title="About"
          className="lg:col-span-7"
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
        </ChartPanel>

        <ChartPanel
          id="details-heading"
          title="Details"
          className="lg:col-span-5"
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
        </ChartPanel>
      </div>

      <div className="grid gap-4 *:min-w-0 lg:grid-cols-12 lg:gap-5">
        <ChartPanel
          id="skills-heading"
          title="Skills"
          className="lg:col-span-7"
          action={<EditLink card="skills-roles" label="skills" />}
          note={
            hasSkills &&
            "Filled badges are graded work samples. Outlined ones are your own claims, until a graded challenge verifies them."
          }
        >
          {hasSkills ? (
            <SkillScoreList scores={scores} claimed={profile?.skills ?? []} />
          ) : (
            <NotYet card="skills-roles">
              No skills yet. List the ones you claim, then let a graded challenge turn
              each into a score.
            </NotYet>
          )}
        </ChartPanel>

        <ChartPanel
          id="roles-heading"
          title="Roles you want next"
          className="lg:col-span-5"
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
        </ChartPanel>
      </div>

      <ChartPanel
        id="visibility-heading"
        title="Who can see what"
        action={
          <Link href="/seeker/settings" className={link}>
            <Settings className="size-3.5" aria-hidden />
            Change in settings
          </Link>
        }
      >
        <ul className="grid gap-5 text-sm md:grid-cols-3 md:gap-8">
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
            Anyone with the link sees your name, headline, location, experience, skills
            and bio.
          </Sight>
          <Sight title="Resume link" status="Limited">
            Only companies you applied to or whose challenge you took, after your verified
            scores.
          </Sight>
        </ul>
      </ChartPanel>
    </div>
  );
}
