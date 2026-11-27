import {
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  Eye,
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
import { ScoreDial } from "@/components/charts/score-dial";
import { CompletionRing } from "@/components/layout/completion-ring";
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

// One line of the visibility summary on the dark tile: what it is, who sees it.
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
            on ? "bg-success text-success-foreground" : "bg-white/10 text-white/80"
          }`}
        >
          {status}
        </span>
      </p>
      <p className="mt-1 text-pretty text-white/60">{children}</p>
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
    profile?.experienceLevel && experienceLevelLabels[profile.experienceLevel],
    profile?.location,
  ].filter((fact): fact is string => Boolean(fact));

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

      <div className="grid gap-4 *:min-w-0 md:grid-cols-12 lg:gap-5">
        <section className="ink-panel flex flex-col justify-center rounded-3xl p-6 sm:p-8 md:col-span-7 xl:col-span-5">
          <p className="inline-flex h-7 w-fit items-center rounded-full bg-white/10 px-3 text-xs font-semibold">
            Your profile
          </p>
          <div className="mt-5 flex items-center gap-4">
            <CompletionRing
              percent={completion.percent}
              href={edit}
              label={`Profile ${completion.percent}% complete. Edit your profile`}
            >
              {photo ? (
                <Image
                  src={photo}
                  alt=""
                  width={80}
                  height={80}
                  className="absolute inset-1.5 size-[calc(100%-0.75rem)] rounded-full object-cover"
                />
              ) : (
                <span className="text-xl font-bold sm:text-2xl">
                  {name.trim().charAt(0).toUpperCase()}
                </span>
              )}
            </CompletionRing>
            <div className="min-w-0">
              <h1 className="flex flex-wrap items-center gap-x-2.5 text-3xl font-bold tracking-tight sm:text-4xl">
                <span className="text-gradient">{name}</span>
                {verified && <VerifiedTick className="size-7 sm:size-8" />}
              </h1>
              {profile?.headline ? (
                <p className="mt-1 text-lg text-pretty text-white/70">
                  {profile.headline}
                </p>
              ) : (
                <Link
                  href={`${edit}#basics`}
                  className="tap-target mt-1 inline-flex items-center gap-1 text-sm font-medium text-white/70 underline-offset-4 hover:text-white hover:underline"
                >
                  <Plus className="size-3.5" aria-hidden />
                  Add a headline
                </Link>
              )}
            </div>
          </div>

          {facts.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2 text-xs font-medium text-white/80">
              {facts.map((fact) => (
                <li key={fact} className="rounded-full bg-white/10 px-3 py-1.5">
                  {fact}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="h-11 px-5 text-sm">
              <Link href={edit}>
                <Pencil aria-hidden />
                Edit profile
              </Link>
            </Button>
            {handle && (
              <Button asChild variant="ink" className="h-11 px-5 text-sm">
                <Link href={`/u/${handle}`}>
                  Public portfolio
                  <ArrowUpRight aria-hidden />
                </Link>
              </Button>
            )}
            <Button asChild variant="ink" className="h-11 px-5 text-sm">
              <Link href="/seeker/settings">
                <Settings aria-hidden />
                Settings
              </Link>
            </Button>
          </div>
        </section>

        <section
          aria-labelledby="strength-heading"
          className="score-panel flex flex-col items-center justify-center rounded-3xl p-6 text-center md:col-span-5 xl:col-span-3"
        >
          <h2
            id="strength-heading"
            className="inline-flex h-7 items-center rounded-full bg-black/20 px-3 text-xs font-semibold"
          >
            Profile strength
          </h2>
          <ScoreDial
            value={completion.percent}
            unit="%"
            caption="complete"
            label="Profile strength"
            className="mt-5"
          />
          {completion.missing.length ? (
            <>
              <p className="mt-2 text-sm text-white/90">Still to add</p>
              <ul className="mt-3 flex flex-wrap justify-center gap-2">
                {completion.missing.map((part) => (
                  <li key={part}>
                    <Link
                      href={`${edit}#${editCard[part] ?? "basics"}`}
                      className="inline-flex min-h-9 items-center gap-1 rounded-full bg-black/20 px-3 text-xs font-semibold transition-colors hover:bg-black/30"
                    >
                      <Plus className="size-3.5" aria-hidden />
                      {part}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-sm text-white/90">Every part is filled in.</p>
          )}
        </section>

        <section
          aria-labelledby="visibility-heading"
          className="@container ink-panel flex flex-col justify-center rounded-3xl p-6 sm:p-7 md:col-span-12 xl:col-span-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="visibility-heading"
              className="inline-flex h-7 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold"
            >
              <Eye className="size-3.5" aria-hidden />
              Who can see what
            </h2>
            <Link
              href="/seeker/settings"
              className="tap-target text-sm font-medium text-white/70 underline-offset-4 hover:text-white hover:underline"
            >
              Change in settings
            </Link>
          </div>
          <ul className="mt-5 grid gap-4 text-sm @2xl:grid-cols-3 @2xl:gap-6">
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
              Only companies you applied to or whose challenge you took, after your
              verified scores.
            </Sight>
          </ul>
        </section>
      </div>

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
    </div>
  );
}
