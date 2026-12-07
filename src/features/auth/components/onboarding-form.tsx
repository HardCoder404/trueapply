"use client";

import { ArrowRight, BriefcaseBusiness, Check, Search } from "lucide-react";
import { useActionState, useState, type ReactNode } from "react";

import { ChoiceGroup } from "@/components/forms/choice-group";
import { Field } from "@/components/forms/field";
import { TagInput } from "@/components/forms/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CompanyField } from "@/features/companies/components/company-field";
import type { CompanyMatch } from "@/features/companies/search";
import { CityField } from "@/features/places/components/city-field";
import {
  companyKindShortLabels,
  companyKinds,
  companySizes,
  experienceLevelLabels,
  experienceLevels,
  industries,
  noticePeriodLabels,
  noticePeriods,
  workModeLabels,
  workModes,
  type UserRole,
} from "@/lib/constants";
import { keepTyped } from "@/lib/keep-typed";
import { cn } from "@/lib/utils";

import { completeOnboarding, type OnboardingState } from "../actions";

type OnboardingFormProps = {
  defaultName: string;
  defaultRole: UserRole | null;
  emailDomain: string | null;
};

const roles = [
  {
    value: "seeker",
    icon: Search,
    label: "I'm looking for work",
    hint: "Prove skills, apply with a verified score",
    next: [
      "Take short challenges on the skills a role asks for",
      "Apply with the verified score next to your profile",
      "Hear back within seven days, with a reason",
    ],
  },
  {
    value: "recruiter",
    icon: BriefcaseBusiness,
    label: "I'm hiring",
    hint: "Post real roles, get ranked applicants",
    next: [
      "Post a role with its salary band and get a Reality Score",
      "Applicants arrive ranked by verified skill scores",
      "Answer each one within seven days, with a reason",
    ],
  },
] as const;

const promises = [
  "The salary band is shown before anyone applies",
  "Applicants are ranked by skills they proved, not keywords",
  "Every applicant hears back within seven days",
];

// The two halves of the set-up screen: who you are on the left, the details
// on the right. On a laptop both sit in the middle of the window and the page
// never scrolls; on a short screen only the details card does.
export function OnboardingForm({
  defaultName,
  defaultRole,
  emailDomain,
}: OnboardingFormProps) {
  const [role, setRole] = useState<UserRole | null>(defaultRole);
  const [domain, setDomain] = useState(emailDomain ?? "");
  // A company picked from the list that already has a team here.
  const [team, setTeam] = useState<CompanyMatch | null>(null);
  const canJoin = Boolean(team && team.domain && team.domain === emailDomain);
  const [state, formAction, pending] = useActionState<OnboardingState, FormData>(
    completeOnboarding,
    null,
  );
  const errors = state?.errors ?? {};
  const picked = roles.find((choice) => choice.value === role);

  return (
    <form
      onReset={keepTyped()}
      action={formAction}
      className="grid w-full gap-4 lg:h-[min(42.5rem,calc(100dvh-4rem))] lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]"
      onChange={(event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.name === "role") {
          setRole(target.value as UserRole);
        }
      }}
    >
      <IntroPanel role={role} next={picked?.next} />

      <section
        aria-label="Your details"
        className="flex min-h-0 flex-col rounded-3xl border border-border bg-card shadow-soft"
      >
        {role ? (
          <>
            <div className="flex-1 overflow-y-auto p-5 sm:px-7 sm:py-5">
              <h2 className="text-lg font-semibold tracking-tight">
                {role === "seeker" ? "About you" : "You and your company"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {role === "seeker"
                  ? "Companies see this next to your verified scores."
                  : "Candidates see this on every role you post."}
              </p>
              <div className="mt-5 grid gap-x-5 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
                {role === "seeker" ? (
                  <SeekerFields defaultName={defaultName} errors={errors} />
                ) : (
                  <RecruiterFields
                    defaultName={defaultName}
                    errors={errors}
                    emailDomain={emailDomain}
                    domain={domain}
                    setDomain={setDomain}
                    team={team}
                    setTeam={setTeam}
                    canJoin={canJoin}
                  />
                )}
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-border px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              {state?.message ? (
                <p role="alert" className="text-sm text-warning-foreground">
                  {state.message}
                </p>
              ) : (
                <p className="text-sm text-muted-foreground">
                  The rest of your {role === "seeker" ? "profile" : "company page"} can be
                  filled in later.
                </p>
              )}
              <Button type="submit" size="lg" disabled={pending} className="shrink-0">
                {pending ? "Saving…" : "Finish setup"}
                <ArrowRight data-icon="inline-end" />
              </Button>
            </div>
          </>
        ) : (
          <RolePreview />
        )}
      </section>
    </form>
  );
}

function IntroPanel({ role, next }: { role: UserRole | null; next?: readonly string[] }) {
  return (
    <div className="ink-panel relative flex flex-col overflow-hidden rounded-3xl p-6 text-white ring-1 ring-white/10 sm:p-7">
      <span className="w-fit rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-white/85">
        Almost there
      </span>
      <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance">
        Set up your <span className="text-gradient-hero">account</span>.
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-white/70">
        Takes a minute. Tell us which side you are on.
      </p>

      <fieldset className="mt-6">
        <legend className="sr-only">What brings you here?</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {roles.map((choice) => (
            <label
              key={choice.value}
              className="group flex cursor-pointer items-center gap-3.5 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 transition-colors hover:bg-white/10 has-checked:bg-white has-checked:text-foreground has-checked:ring-white has-focus-visible:ring-3 has-focus-visible:ring-[#a78bfa]"
            >
              <input
                id={`role-${choice.value}`}
                type="radio"
                name="role"
                value={choice.value}
                defaultChecked={choice.value === role}
                required
                className="sr-only"
              />
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 group-has-checked:bg-brand group-has-checked:text-white">
                <choice.icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{choice.label}</span>
                <span className="block text-xs text-white/65 group-has-checked:text-muted-foreground">
                  {choice.hint}
                </span>
              </span>
              <span
                aria-hidden
                className="grid size-5 shrink-0 place-items-center rounded-full ring-1 ring-white/30 group-has-checked:bg-primary group-has-checked:ring-primary"
              >
                <Check className="size-3 opacity-0 group-has-checked:opacity-100" />
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-6 hidden lg:mt-auto lg:block lg:pt-6">
        <p className="text-xs font-semibold tracking-wider text-white/55 uppercase">
          {next ? "What happens next" : "On every role here"}
        </p>
        <ol className="mt-3 space-y-3">
          {(next ?? promises).map((step, index) => (
            <li key={step} className="flex gap-3 text-sm text-white/80">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-white">
                {index + 1}
              </span>
              <span className="pt-0.5 leading-snug">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

// Before a side is picked: what each side gets, and a way to pick it here too.
function RolePreview() {
  return (
    <div className="flex flex-1 flex-col p-5 sm:p-7">
      <h2 className="text-lg font-semibold tracking-tight">Pick what brings you here</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        The questions change with your answer. You can only be one of the two on this
        account.
      </p>
      <div className="mt-6 grid flex-1 gap-4 md:grid-cols-2">
        {roles.map((choice) => (
          <label
            key={choice.value}
            htmlFor={`role-${choice.value}`}
            className="group flex cursor-pointer flex-col rounded-2xl border border-border bg-secondary/40 p-5 transition-colors hover:border-primary/50 hover:bg-accent/40"
          >
            <span className="grid size-11 place-items-center rounded-xl bg-brand text-white">
              <choice.icon className="size-5" aria-hidden />
            </span>
            <span className="mt-4 text-base font-semibold">{choice.label}</span>
            <span className="mt-0.5 text-sm text-muted-foreground">{choice.hint}</span>
            <ol className="mt-5 space-y-3">
              {choice.next.map((step, index) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
                    {index + 1}
                  </span>
                  <span className="pt-0.5 leading-snug text-foreground/80">{step}</span>
                </li>
              ))}
            </ol>
            <span className="mt-auto flex items-center gap-1.5 pt-6 text-sm font-semibold text-primary">
              Continue as {choice.value === "seeker" ? "a job seeker" : "a hiring team"}
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

type Errors = Partial<Record<string, string[]>>;

function Wide({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("md:col-span-2 xl:col-span-3", className)}>{children}</div>;
}

function SeekerFields({ defaultName, errors }: { defaultName: string; errors: Errors }) {
  return (
    <>
      <Field id="name" label="Your name" error={errors.name?.[0]}>
        <Input
          id="name"
          name="name"
          defaultValue={defaultName}
          autoComplete="name"
          required
          maxLength={80}
        />
      </Field>
      <Field
        id="headline"
        label="Professional headline"
        optional
        error={errors.headline?.[0]}
      >
        <Input
          id="headline"
          name="headline"
          placeholder="Frontend engineer who ships"
          maxLength={120}
        />
      </Field>
      <Field
        id="currentPosition"
        label="Current position"
        optional
        error={errors.currentPosition?.[0]}
      >
        <Input
          id="currentPosition"
          name="currentPosition"
          placeholder="SDE 1 at Acme, or final-year student"
          autoComplete="organization-title"
          maxLength={100}
        />
      </Field>
      <Field id="location" label="Current city" optional error={errors.location?.[0]}>
        <CityField id="location" name="location" />
      </Field>
      <Field id="workMode" label="Work mode" optional error={errors.workMode?.[0]}>
        <Select id="workMode" name="workMode" defaultValue="" className="w-full">
          <option value="">Pick one</option>
          {workModes.map((mode) => (
            <option key={mode} value={mode}>
              {workModeLabels[mode]}
            </option>
          ))}
        </Select>
      </Field>
      <Field
        id="noticePeriod"
        label="Can join in"
        optional
        error={errors.noticePeriod?.[0]}
      >
        <Select id="noticePeriod" name="noticePeriod" defaultValue="" className="w-full">
          <option value="">Pick one</option>
          {noticePeriods.map((period) => (
            <option key={period} value={period}>
              {noticePeriodLabels[period]}
            </option>
          ))}
        </Select>
      </Field>
      <Wide>
        <Field
          id="skills"
          label="Skills"
          hint="Press Enter after each one."
          error={errors.skills?.[0]}
        >
          <TagInput
            id="skills"
            name="skills"
            placeholder="React, Postgres, Go…"
            describedBy="skills-hint"
          />
        </Field>
      </Wide>
      <Wide>
        <ChoiceGroup
          name="experienceLevel"
          label="Experience"
          columns={5}
          choices={experienceLevels.map((level) => ({
            value: level,
            label: level === "intern" ? "Student / intern" : experienceLevelLabels[level],
          }))}
          error={errors.experienceLevel?.[0]}
        />
      </Wide>
      <Wide>
        <Field id="bio" label="About you" optional error={errors.bio?.[0]}>
          <Textarea
            id="bio"
            name="bio"
            rows={2}
            maxLength={600}
            placeholder="What you have built, what you want to build next."
          />
        </Field>
      </Wide>
    </>
  );
}

function RecruiterFields({
  defaultName,
  errors,
  emailDomain,
  domain,
  setDomain,
  team,
  setTeam,
  canJoin,
}: {
  defaultName: string;
  errors: Errors;
  emailDomain: string | null;
  domain: string;
  setDomain: (value: string) => void;
  team: CompanyMatch | null;
  setTeam: (value: CompanyMatch | null) => void;
  canJoin: boolean;
}) {
  return (
    <>
      <Field id="name" label="Your name" error={errors.name?.[0]}>
        <Input
          id="name"
          name="name"
          defaultValue={defaultName}
          autoComplete="name"
          required
          maxLength={80}
        />
      </Field>
      <Field id="jobTitle" label="Your role there" error={errors.jobTitle?.[0]}>
        <Input
          id="jobTitle"
          name="jobTitle"
          placeholder="Talent partner, Founder…"
          autoComplete="organization-title"
          required
          maxLength={80}
        />
      </Field>
      <Field
        id="companyName"
        label="Company"
        hint="Pick it from the list, or type the full name."
        error={errors.companyName?.[0]}
      >
        <CompanyField
          id="companyName"
          name="companyName"
          describedBy="companyName-hint"
          invalid={Boolean(errors.companyName)}
          onType={() => setTeam(null)}
          onPick={(match) => {
            setTeam(match.member ? match : null);
            if (match.domain) setDomain(match.domain);
          }}
        />
      </Field>
      <Field
        id="companyDomain"
        label="Company domain"
        hint={
          emailDomain
            ? `Same as your email (${emailDomain})? You get the verified mark.`
            : "Used to verify you work there."
        }
        error={errors.companyDomain?.[0]}
      >
        <Input
          id="companyDomain"
          name="companyDomain"
          placeholder="acme.com"
          value={domain}
          onChange={(event) => setDomain(event.target.value)}
          inputMode="url"
          required
        />
      </Field>

      {team ? (
        <Wide className="xl:col-span-2">
          <p
            className={cn(
              "rounded-2xl px-4 py-3 text-sm leading-relaxed",
              canJoin
                ? "bg-accent text-accent-foreground"
                : "bg-warning text-warning-foreground",
            )}
          >
            {canJoin
              ? `${team.name} is already on TrueApply. You will join its team and share its roles and applicants.`
              : `${team.name} is already on TrueApply. To join its team, sign up with your @${team.domain} email.`}
          </p>
        </Wide>
      ) : (
        <>
          <Field id="headquarters" label="Headquarters" error={errors.headquarters?.[0]}>
            <CityField id="headquarters" name="headquarters" required />
          </Field>
          <Field id="industry" label="Industry" error={errors.industry?.[0]}>
            <Select
              id="industry"
              name="industry"
              required
              defaultValue=""
              className="w-full"
            >
              <option value="" disabled>
                Pick one
              </option>
              {industries.map((industry) => (
                <option key={industry}>{industry}</option>
              ))}
            </Select>
          </Field>
          <Wide>
            <ChoiceGroup
              name="kind"
              label="What kind of company"
              columns={4}
              choices={companyKinds.map((kind) => ({
                value: kind,
                label: companyKindShortLabels[kind],
              }))}
              error={errors.kind?.[0]}
            />
          </Wide>
          <Wide>
            <ChoiceGroup
              name="companySize"
              label="Company size, in people"
              columns={5}
              choices={companySizes.map((size) => ({ value: size, label: size }))}
              error={errors.companySize?.[0]}
            />
          </Wide>
          <div className="xl:col-span-2">
            <Field id="tagline" label="Tagline" optional error={errors.tagline?.[0]}>
              <Input
                id="tagline"
                name="tagline"
                placeholder="Payments infrastructure for Indian SaaS"
                maxLength={100}
              />
            </Field>
          </div>
          <Field
            id="linkedinUrl"
            label="LinkedIn page"
            optional
            error={errors.linkedinUrl?.[0]}
          >
            <Input
              id="linkedinUrl"
              name="linkedinUrl"
              type="url"
              inputMode="url"
              placeholder="https://linkedin.com/company/…"
              maxLength={300}
            />
          </Field>
        </>
      )}
    </>
  );
}
