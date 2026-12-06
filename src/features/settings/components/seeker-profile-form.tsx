"use client";

import { useClerk } from "@clerk/nextjs";
import { ArrowUpRight, Check, GraduationCap, Lock } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";

import { NumberInput } from "@/components/forms/number-input";
import { PhoneInput } from "@/components/forms/phone-input";
import { SegmentedChoice } from "@/components/forms/segmented-choice";
import { Field } from "@/components/forms/field";
import { SwitchRow } from "@/components/forms/switch-row";
import { TagInput } from "@/components/forms/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { VerifiedText } from "@/components/verified-text";
import {
  seekerCompletion,
  type CompletionProfile,
} from "@/features/auth/profile-completion";
import type { EducationEntry } from "@/db/schema";
import type { SeekerProfile, User } from "@/features/auth/types";
import {
  experienceLevelLabels,
  experienceLevels,
  noticePeriodLabels,
  noticePeriods,
  workModeLabels,
  workModes,
} from "@/lib/constants";

import { inrToLakhs } from "@/lib/format";
import { cn } from "@/lib/utils";
import { keepTyped } from "@/lib/keep-typed";

import { saveSeekerProfile, type SettingsState } from "../actions";
import type { DialCode } from "../dial-codes";
import { profileLinks } from "../links";
import { profilePageParts, profileSections } from "../profile-sections";
import { ExtraLinks } from "./extra-links";

const two = "mt-6 grid gap-5 sm:grid-cols-2";
const wide = "sm:col-span-2";

// One card of the form. It can be linked to from the profile page, and stops
// clear of the sticky header when it is.
type Draft = {
  completion: ReturnType<typeof seekerCompletion>;
  // Optional sections that have something in them, by section id.
  filled: Record<string, boolean>;
};

function savedDraft(profile: SeekerProfile | null): Draft {
  return {
    completion: seekerCompletion(profile),
    filled: {
      links: profileLinks(profile).length > 0,
      resume: Boolean(profile?.resumeUrl),
    },
  };
}

function formDraft(values: FormData, education: EducationEntry[]): Draft {
  const text = (key: string) => {
    const value = values.get(key);
    return typeof value === "string" && value.trim() ? value.trim() : null;
  };
  const list = (key: string) =>
    values.getAll(key).filter((item): item is string => typeof item === "string");
  return {
    completion: seekerCompletion({
      headline: text("headline"),
      currentPosition: text("currentPosition"),
      location: text("location"),
      skills: list("skills"),
      preferredRoles: list("preferredRoles"),
      bio: text("bio"),
      phone: text("phone"),
      // Only presence counts here; the server checks the values.
      experienceLevel: text("experienceLevel") as CompletionProfile["experienceLevel"],
      noticePeriod: text("noticePeriod") as CompletionProfile["noticePeriod"],
      workMode: text("workMode") as CompletionProfile["workMode"],
      // Added on the profile page, not here, so the saved list stands.
      education,
    }),
    filled: {
      links:
        ["websiteUrl", "githubUrl", "linkedinUrl", "xUrl"].some(text) ||
        list("linkUrl").length > 0,
      resume: Boolean(text("resumeUrl")),
    },
  };
}

function Card({
  id,
  title,
  lead,
  locked = false,
  aside,
  className,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  // Shown at the right of the heading, such as a character count.
  aside?: ReactNode;
  className?: string;
  // Everything on the card stays off the public portfolio.
  locked?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 id={`${id}-heading`} className="text-lg font-bold tracking-tight">
          {title}
        </h2>
        {locked && (
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-secondary px-2.5 text-xs font-semibold text-muted-foreground">
            <Lock className="size-3" aria-hidden />
            Private
          </span>
        )}
        {aside && <div className="ml-auto">{aside}</div>}
      </div>
      <p id={`${id}-lead`} className="mt-1 text-sm text-pretty text-muted-foreground">
        {lead}
      </p>
      {children}
    </section>
  );
}

// Cost to company, typed in lakhs a year and kept in rupees. Its label sits
// inside the field, before the rupee sign, so the pair reads as one line.
function CtcField({
  id,
  label,
  placeholder,
  value,
  error,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: number | null | undefined;
  error?: string;
}) {
  return (
    <div>
      <div className="relative">
        <label
          htmlFor={id}
          className="absolute inset-y-0 left-4 flex items-center gap-3 text-sm text-muted-foreground"
        >
          <span className="w-16">{label}</span>
          <span aria-hidden>₹</span>
        </label>
        <NumberInput
          id={id}
          name={id}
          kind="decimal"
          max={500}
          autoComplete="off"
          placeholder={placeholder}
          defaultValue={value ? inrToLakhs(value) : ""}
          aria-describedby={error ? `${id}-error` : "ctc-hint"}
          aria-invalid={Boolean(error)}
          maxLength={6}
          className="pl-[7.25rem]"
        />
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-2 text-sm text-muted-foreground">
          {error}
        </p>
      )}
    </div>
  );
}

// One question in a card: its heading, an optional tag beside it, the answer
// and any error under it.
function Question({
  id,
  title,
  tag,
  error,
  children,
}: {
  id: string;
  title: string;
  tag?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p id={`${id}-title`} className="text-sm font-medium">
          {title}
        </p>
        {tag}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-sm text-muted-foreground">
          {error}
        </p>
      )}
    </div>
  );
}

// Everything the profile says about the seeker. On wide screens a sticky
// column beside it maps the cards and holds the save button; on a phone that
// column is just the save bar, pinned to the bottom. Saving goes back to the
// read-only page.
export function SeekerProfileForm({
  user,
  signIn,
  dialCodes,
  profile,
}: {
  user: User;
  // The live sign-in address, which is changed in Clerk, not here, and not
  // at all when it came with a Google sign-in.
  signIn: { email: string; emailVerified: boolean; fromGoogle: boolean };
  // Countries and their calling codes, for the phone number.
  dialCodes: DialCode[];
  profile: SeekerProfile | null;
}) {
  const clerk = useClerk();
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    saveSeekerProfile,
    null,
  );
  const errors = state?.errors ?? {};
  const hasErrors = Object.values(errors).some((messages) => messages?.length);
  // The sidebar follows the form as it is filled in, not the saved profile.
  const form = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => savedDraft(profile));
  const education = profile?.education;
  useEffect(() => {
    const element = form.current;
    if (!element) return;
    // Read once a frame, after React has handled the event. Reading inside the
    // event would re-render before React sees the keystroke and undo it in
    // controlled fields such as the tag inputs.
    let frame = 0;
    const read = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setDraft(formDraft(new FormData(element), education ?? [])),
      );
    };
    // Typing and choosing fire input and change; tags and added links are
    // hidden fields that React adds, removes or rewrites, so watch those too.
    const observer = new MutationObserver(read);
    observer.observe(element, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ["value"],
    });
    element.addEventListener("input", read);
    element.addEventListener("change", read);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      element.removeEventListener("input", read);
      element.removeEventListener("change", read);
    };
  }, [education]);
  const { completion } = draft;
  const [bioLength, setBioLength] = useState(profile?.bio?.length ?? 0);

  return (
    <form
      onReset={keepTyped()}
      ref={form}
      action={formAction}
      className="grid gap-5 *:min-w-0 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start xl:grid-cols-[18rem_minmax(0,1fr)]"
    >
      <aside className="sticky bottom-4 z-10 order-last rounded-3xl border border-border bg-card/95 p-3 shadow-lift backdrop-blur-sm lg:top-24 lg:bottom-auto lg:order-none lg:bg-card lg:shadow-soft">
        <nav aria-label="Parts of the form" className="hidden lg:block">
          <div className="px-3 pt-2 pb-4">
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <p className="font-semibold">Profile strength</p>
              <p className="font-bold tabular-nums">{completion.percent}%</p>
            </div>
            <div
              aria-hidden
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary"
            >
              <div
                className="h-full rounded-full bg-brand transition-[width] duration-300"
                style={{ width: `${completion.percent}%` }}
              />
            </div>
          </div>
          <ul className="space-y-0.5 border-t border-border pt-3">
            {profileSections.map((section) => {
              const missing = section.parts.filter((part) =>
                completion.missing.includes(part),
              ).length;
              // A section with nothing counted is done once anything is in it.
              const done = section.parts.length
                ? missing === 0
                : Boolean(draft.filled[section.id]);
              return (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition-colors hover:bg-secondary"
                  >
                    <section.icon
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {section.label ?? section.title}
                    </span>
                    {done ? (
                      <span className="grid size-5 shrink-0 place-items-center rounded-full bg-success-foreground text-white">
                        <Check className="size-3" strokeWidth={3} aria-hidden />
                        <span className="sr-only">, done</span>
                      </span>
                    ) : missing > 0 ? (
                      <span className="shrink-0 rounded-full bg-warning px-2 py-0.5 text-[11px] font-semibold text-warning-foreground">
                        {missing} to add
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs text-muted-foreground">
                        Optional
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
            {/* Filled in on the profile page, one entry at a time. */}
            <li>
              <Link
                href={profilePageParts.Education}
                className="flex min-h-11 items-center gap-3 rounded-2xl px-3 text-sm font-medium transition-colors hover:bg-secondary"
              >
                <GraduationCap
                  className="size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <span className="min-w-0 flex-1 truncate">Education</span>
                {completion.missing.includes("Education") ? (
                  <span className="shrink-0 rounded-full bg-warning px-2 py-0.5 text-[11px] font-semibold text-warning-foreground">
                    On profile
                  </span>
                ) : (
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-success-foreground text-white">
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                    <span className="sr-only">, done</span>
                  </span>
                )}
              </Link>
            </li>
          </ul>
        </nav>

        <div className="grid grid-cols-2 gap-2.5 lg:mt-3 lg:grid-cols-1 lg:border-t lg:border-border lg:px-1 lg:pt-4 lg:pb-1">
          <Button type="submit" disabled={pending} className="h-11 text-sm">
            {pending ? "Saving…" : "Save changes"}
          </Button>
          <Button asChild variant="secondary" className="h-11 text-sm">
            <Link href="/seeker/profile">Cancel</Link>
          </Button>
          {(state?.message || hasErrors) && (
            <p
              role="alert"
              className="col-span-2 px-1 text-sm text-warning-foreground lg:col-span-1"
            >
              {state?.message ?? "Some fields need a look. They are marked above."}
            </p>
          )}
        </div>
      </aside>

      <div className="space-y-5">
        <Card id="basics" title="Basics" lead="The lines a company reads first.">
          <div className={two}>
            <Field
              id="name"
              label="Your name"
              hint="As companies and your portfolio show it."
              error={errors.name?.[0]}
            >
              <Input
                id="name"
                name="name"
                aria-describedby={errors.name ? "name-error" : "name-hint"}
                defaultValue={user.name}
                autoComplete="name"
                required
                maxLength={80}
              />
            </Field>
            <Field
              id="headline"
              label="Professional headline"
              hint="Shown under your name. What you do, not your job title."
              error={errors.headline?.[0]}
            >
              <Input
                id="headline"
                name="headline"
                aria-describedby={errors.headline ? "headline-error" : "headline-hint"}
                defaultValue={profile?.headline ?? ""}
                placeholder="Frontend engineer who ships"
                maxLength={120}
              />
            </Field>
            <Field
              id="currentPosition"
              label="Current role"
              hint="Your job and company now, or your course and college."
              error={errors.currentPosition?.[0]}
            >
              <Input
                id="currentPosition"
                name="currentPosition"
                aria-describedby={
                  errors.currentPosition
                    ? "currentPosition-error"
                    : "currentPosition-hint"
                }
                defaultValue={profile?.currentPosition ?? ""}
                placeholder="Frontend engineer at Razorpay"
                autoComplete="organization-title"
                maxLength={100}
              />
            </Field>
            <Field
              id="location"
              label="Current city"
              hint="Where you live now, so companies know if you can come in."
              error={errors.location?.[0]}
            >
              <Input
                id="location"
                name="location"
                aria-describedby={errors.location ? "location-error" : "location-hint"}
                defaultValue={profile?.location ?? ""}
                placeholder="Bengaluru, India"
                autoComplete="address-level2"
                maxLength={80}
              />
            </Field>
          </div>
        </Card>

        <Card
          id="skills-roles"
          title="Skills and roles"
          lead="What you can do, and what you want to do next."
        >
          <div className={two}>
            <div className={wide}>
              <Field
                id="skills"
                label="Skills"
                hint="Claims stay outlined until a graded challenge verifies them."
                error={errors.skills?.[0]}
              >
                <TagInput
                  id="skills"
                  name="skills"
                  defaultTags={profile?.skills ?? []}
                  describedBy="skills-hint"
                />
              </Field>
            </div>
            <div className={wide}>
              <Field
                id="preferredRoles"
                label="Roles you want next"
                hint="Up to 5. Companies searching the talent pool match on these."
                error={errors.preferredRoles?.[0]}
              >
                <TagInput
                  id="preferredRoles"
                  name="preferredRoles"
                  max={5}
                  placeholder="e.g. Senior Frontend Engineer"
                  defaultTags={profile?.preferredRoles ?? []}
                  describedBy="preferredRoles-hint"
                />
              </Field>
            </div>
          </div>
        </Card>

        <div className="@container">
          <div className="grid gap-5 @[65rem]:grid-cols-2">
            <Card
              id="work"
              className="flex flex-col"
              title="Experience and preferences"
              lead="How far along you are, when you could start and where you would work."
            >
              <div className="mt-6 space-y-5">
                <Question
                  id="experienceLevel"
                  title="Experience"
                  error={errors.experienceLevel?.[0]}
                >
                  <SegmentedChoice
                    name="experienceLevel"
                    labelledBy="experienceLevel-title"
                    describedBy={
                      errors.experienceLevel ? "experienceLevel-error" : undefined
                    }
                    defaultValue={profile?.experienceLevel}
                    choices={experienceLevels.map((level) => ({
                      value: level,
                      label:
                        level === "intern" ? (
                          <>
                            Student<span className="sr-only"> or intern</span>
                          </>
                        ) : (
                          experienceLevelLabels[level]
                        ),
                    }))}
                  />
                </Question>
                <Question
                  id="noticePeriod"
                  title="Notice period"
                  error={errors.noticePeriod?.[0]}
                >
                  <SegmentedChoice
                    name="noticePeriod"
                    labelledBy="noticePeriod-title"
                    describedBy={errors.noticePeriod ? "noticePeriod-error" : undefined}
                    defaultValue={profile?.noticePeriod}
                    choices={noticePeriods.map((period) => ({
                      value: period,
                      label: noticePeriodLabels[period],
                    }))}
                  />
                </Question>
                <Question
                  id="workMode"
                  title="Work preference"
                  error={errors.workMode?.[0]}
                >
                  <SegmentedChoice
                    name="workMode"
                    labelledBy="workMode-title"
                    describedBy={errors.workMode ? "workMode-error" : undefined}
                    defaultValue={profile?.workMode}
                    choices={workModes.map((mode) => ({
                      value: mode,
                      label: workModeLabels[mode],
                    }))}
                  />
                </Question>
              </div>
            </Card>

            <Card
              id="about"
              title="About"
              lead="What you build, what you care about and what you want next."
              aside={
                <span className="text-xs text-muted-foreground tabular-nums">
                  {bioLength}/600
                </span>
              }
              className="flex flex-col"
            >
              <Textarea
                id="bio"
                name="bio"
                rows={5}
                maxLength={600}
                defaultValue={profile?.bio ?? ""}
                onChange={(event) => setBioLength(event.target.value.length)}
                aria-labelledby="about-heading"
                aria-describedby={errors.bio ? "bio-error" : "about-lead"}
                aria-invalid={Boolean(errors.bio)}
                className="mt-4 min-h-40 grow basis-0 resize-none @[65rem]:min-h-20"
              />
              {errors.bio && (
                <p id="bio-error" className="mt-2 text-sm text-muted-foreground">
                  {errors.bio[0]}
                </p>
              )}

              <div className="mt-5 border-t border-border pt-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-bold tracking-tight">Compensation</h3>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
                    <Lock className="size-3" aria-hidden />
                    Private · Optional
                  </span>
                </div>
                <p
                  id="ctc-hint"
                  className="mt-1 text-sm text-pretty text-muted-foreground"
                >
                  CTC in lakhs a year. Shown only with your contact details.
                </p>
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  <CtcField
                    id="currentCtc"
                    label="Current"
                    placeholder="8.5"
                    value={profile?.currentCtc}
                    error={errors.currentCtc?.[0]}
                  />
                  <CtcField
                    id="expectedCtc"
                    label="Expected"
                    placeholder="12"
                    value={profile?.expectedCtc}
                    error={errors.expectedCtc?.[0]}
                  />
                </div>
              </div>
            </Card>
          </div>
        </div>

        <Card
          id="links"
          title="Links"
          lead="Where your work lives. These show on your public portfolio and CV."
        >
          <div className={two}>
            <Field
              id="websiteUrl"
              label="Website"
              optional
              error={errors.websiteUrl?.[0]}
            >
              <Input
                id="websiteUrl"
                name="websiteUrl"
                type="url"
                inputMode="url"
                placeholder="https://"
                defaultValue={profile?.websiteUrl ?? ""}
                maxLength={300}
              />
            </Field>
            <Field id="githubUrl" label="GitHub" optional error={errors.githubUrl?.[0]}>
              <Input
                id="githubUrl"
                name="githubUrl"
                type="url"
                inputMode="url"
                placeholder="https://github.com/"
                defaultValue={profile?.githubUrl ?? ""}
                maxLength={300}
              />
            </Field>
            <Field
              id="linkedinUrl"
              label="LinkedIn"
              optional
              error={errors.linkedinUrl?.[0]}
            >
              <Input
                id="linkedinUrl"
                name="linkedinUrl"
                type="url"
                inputMode="url"
                placeholder="https://www.linkedin.com/in/"
                defaultValue={profile?.linkedinUrl ?? ""}
                maxLength={300}
              />
            </Field>
            <Field id="xUrl" label="X" optional error={errors.xUrl?.[0]}>
              <Input
                id="xUrl"
                name="xUrl"
                type="url"
                inputMode="url"
                placeholder="https://x.com/"
                defaultValue={profile?.xUrl ?? ""}
                maxLength={300}
              />
            </Field>
          </div>
          <ExtraLinks initial={profile?.links ?? []} error={errors.links?.[0]} />
        </Card>

        <Card
          id="resume"
          title="Resume"
          locked
          lead="Companies see it only after you apply to their role or take their challenge."
        >
          <div className="mt-6 space-y-5">
            <Field
              id="resumeUrl"
              label="Resume link"
              optional
              hint="A Google Drive, Dropbox or personal-site link anyone with it can open."
              error={errors.resumeUrl?.[0]}
            >
              <Input
                id="resumeUrl"
                name="resumeUrl"
                type="url"
                inputMode="url"
                placeholder="https://"
                defaultValue={profile?.resumeUrl ?? ""}
                aria-describedby="resumeUrl-hint"
                maxLength={300}
              />
            </Field>
            {user.handle && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-secondary/60 px-4 py-3.5 text-sm">
                <p className="min-w-0 text-pretty text-muted-foreground">
                  No file to link? Your printable CV is built from this profile.
                </p>
                <Link
                  href={`/u/${user.handle}/cv`}
                  className="tap-target inline-flex shrink-0 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline"
                >
                  Open your CV
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              </div>
            )}
          </div>
        </Card>

        <Card
          id="contact"
          title="Contact"
          locked
          lead="How a company you applied to, or whose challenge you took, can reach you."
        >
          <div className={two}>
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <Label id="email-label">Email</Label>
                {!signIn.fromGoogle && (
                  <button
                    type="button"
                    onClick={() => clerk.openUserProfile()}
                    className="tap-target text-xs font-medium text-primary underline-offset-4 hover:underline"
                  >
                    Change
                  </button>
                )}
              </div>
              {/* Shown, not typed in: it cannot take a caret or focus. */}
              <div
                id="email"
                role="group"
                aria-labelledby="email-label"
                aria-describedby="email-hint"
                className="flex h-11 items-center gap-3 rounded-full border border-input bg-secondary/60 px-4 text-base text-muted-foreground md:text-sm"
              >
                <span className="min-w-0 flex-1 truncate">{signIn.email}</span>
                {signIn.emailVerified && <VerifiedText />}
              </div>
              <p id="email-hint" className="text-xs text-muted-foreground">
                {signIn.fromGoogle
                  ? "From your Google sign-in, so it stays as it is. Updates come here."
                  : "Your sign-in address. TrueApply sends your updates here."}
              </p>
            </div>
            <Field
              id="phone"
              label="Phone number"
              hint="Pick the country, then type the number."
              error={errors.phone?.[0]}
            >
              <PhoneInput
                id="phone"
                name="phone"
                codes={dialCodes}
                defaultValue={profile?.phone}
                describedBy={errors.phone ? "phone-error" : "phone-hint"}
                invalid={Boolean(errors.phone)}
              />
            </Field>
          </div>
          <div className="mt-6 divide-y divide-border border-t border-border pt-5">
            <SwitchRow
              name="whatsapp"
              title="Reachable on WhatsApp"
              defaultChecked={profile?.whatsapp ?? false}
              error={errors.whatsapp?.[0]}
            >
              Companies that can see your number may message it on WhatsApp.
            </SwitchRow>
            <SwitchRow
              name="shareEmail"
              title="Share my email as well"
              defaultChecked={profile?.shareEmail ?? false}
            >
              They see your email beside your phone number. Off, they see only the number.
            </SwitchRow>
          </div>
        </Card>
      </div>
    </form>
  );
}
