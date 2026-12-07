"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  companyKindLabels,
  companyKinds,
  companySizes,
  experienceLevelLabels,
  experienceLevels,
  industries,
  type UserRole,
} from "@/lib/constants";

import { completeOnboarding, type OnboardingState } from "../actions";
import { ChoiceGroup } from "@/components/forms/choice-group";
import { Field } from "@/components/forms/field";
import { TagInput } from "@/components/forms/tag-input";
import { CompanyField } from "@/features/companies/components/company-field";
import type { CompanyMatch } from "@/features/companies/search";
import { keepTyped } from "@/lib/keep-typed";
import { cn } from "@/lib/utils";

type OnboardingFormProps = {
  defaultName: string;
  defaultRole: UserRole | null;
  emailDomain: string | null;
};

const roleChoices = [
  {
    value: "seeker",
    label: "I'm looking for work",
    hint: "Prove skills, apply with a verified score",
  },
  {
    value: "recruiter",
    label: "I'm hiring",
    hint: "Post real roles, get ranked applicants",
  },
] as const;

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

  return (
    <form
      onReset={keepTyped()}
      action={formAction}
      className="space-y-8"
      onChange={(event) => {
        const target = event.target;
        if (target instanceof HTMLInputElement && target.name === "role") {
          setRole(target.value as UserRole);
        }
      }}
    >
      <ChoiceGroup
        name="role"
        label="What brings you here?"
        choices={roleChoices}
        defaultValue={role ?? undefined}
      />

      {role && (
        <div className="space-y-6">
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

          {role === "seeker" ? (
            <>
              <Field
                id="headline"
                label="Professional headline"
                optional
                hint="One line. What you do, not your job title."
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
                id="skills"
                label="Skills"
                hint="Press Enter or comma after each skill. Verified scores come later."
                error={errors.skills?.[0]}
              >
                <TagInput
                  id="skills"
                  name="skills"
                  placeholder="React, Postgres, Go…"
                  describedBy="skills-hint"
                />
              </Field>
              <ChoiceGroup
                name="experienceLevel"
                label="Experience"
                columns={3}
                choices={experienceLevels.map((level) => ({
                  value: level,
                  label: experienceLevelLabels[level],
                }))}
                error={errors.experienceLevel?.[0]}
              />
              <Field id="location" label="Current city" optional error={errors.location?.[0]}>
                <Input
                  id="location"
                  name="location"
                  placeholder="Bengaluru, India"
                  autoComplete="address-level2"
                  maxLength={80}
                />
              </Field>
              <Field id="bio" label="About you" optional error={errors.bio?.[0]}>
                <Textarea
                  id="bio"
                  name="bio"
                  rows={4}
                  maxLength={600}
                  placeholder="What you have built, what you want to build next."
                />
              </Field>
            </>
          ) : (
            <>
              <Field
                id="jobTitle"
                label="Your role there"
                hint="Candidates see who they are talking to."
                error={errors.jobTitle?.[0]}
              >
                <Input
                  id="jobTitle"
                  name="jobTitle"
                  placeholder="Talent partner, Engineering manager, Founder"
                  autoComplete="organization-title"
                  required
                  maxLength={80}
                />
              </Field>
              <Field
                id="companyName"
                label="Company"
                hint="Pick it from the list if it shows up. Not listed? Type the full name."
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
                    ? `Matches your email domain (${emailDomain})? Your company gets the verified mark.`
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
              ) : (
                <>
                  <div className="grid gap-6 sm:grid-cols-2">
                    <Field
                      id="headquarters"
                      label="Headquarters"
                      error={errors.headquarters?.[0]}
                    >
                      <Input
                        id="headquarters"
                        name="headquarters"
                        placeholder="Bengaluru, India"
                        autoComplete="address-level2"
                        required
                        maxLength={80}
                      />
                    </Field>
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
                  </div>
                  <ChoiceGroup
                    name="kind"
                    label="What kind of company"
                    choices={companyKinds.map((kind) => ({
                      value: kind,
                      label: companyKindLabels[kind],
                    }))}
                    error={errors.kind?.[0]}
                  />
                  <ChoiceGroup
                    name="companySize"
                    label="Company size"
                    columns={3}
                    choices={companySizes.map((size) => ({
                      value: size,
                      label: size,
                      hint: "people",
                    }))}
                    error={errors.companySize?.[0]}
                  />
                  <ChoiceGroup
                    name="industry"
                    label="Industry"
                    columns={3}
                    choices={industries.map((industry) => ({
                      value: industry,
                      label: industry,
                    }))}
                    error={errors.industry?.[0]}
                  />
                </>
              )}
            </>
          )}

          {state?.message && (
            <p
              role="alert"
              className="rounded-2xl bg-warning px-4 py-3 text-sm text-warning-foreground"
            >
              {state.message}
            </p>
          )}

          <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
            {pending ? "Saving…" : "Finish setup"}
            <ArrowRight data-icon="inline-end" />
          </Button>
        </div>
      )}
    </form>
  );
}
