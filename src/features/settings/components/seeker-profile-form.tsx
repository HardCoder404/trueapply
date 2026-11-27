"use client";

import Link from "next/link";
import { useActionState } from "react";

import { ChoiceGroup } from "@/components/forms/choice-group";
import { Field } from "@/components/forms/field";
import { TagInput } from "@/components/forms/tag-input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { SeekerProfile, User } from "@/features/auth/types";
import { experienceLevelLabels, experienceLevels } from "@/lib/constants";

import { saveSeekerProfile, type SettingsState } from "../actions";
import { SaveRow } from "./save-row";

// Each card can be linked to from the profile page, and stops clear of the
// sticky header when it is.
const card =
  "scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6";

// Everything the profile says about the seeker. Saving goes back to the
// read-only page.
export function SeekerProfileForm({
  user,
  profile,
}: {
  user: User;
  profile: SeekerProfile | null;
}) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    saveSeekerProfile,
    null,
  );
  const errors = state?.errors ?? {};

  return (
    <form action={formAction} className="space-y-6">
      <section id="basics" aria-labelledby="basics-heading" className={card}>
        <Badge asChild className="h-7 px-3 font-semibold">
          <h2 id="basics-heading">Basics</h2>
        </Badge>
        <div className="mt-5 space-y-5">
          <Field id="name" label="Your name" error={errors.name?.[0]}>
            <Input
              id="name"
              name="name"
              defaultValue={user.name}
              autoComplete="name"
              required
              maxLength={80}
            />
          </Field>

          <Field
            id="headline"
            label="Headline"
            optional
            hint="One line. What you do, not your job title."
            error={errors.headline?.[0]}
          >
            <Input
              id="headline"
              name="headline"
              defaultValue={profile?.headline ?? ""}
              maxLength={120}
            />
          </Field>
        </div>
      </section>

      <section id="skills-roles" aria-labelledby="skills-heading" className={card}>
        <Badge asChild className="h-7 px-3 font-semibold">
          <h2 id="skills-heading">Skills and roles</h2>
        </Badge>
        <div className="mt-5 space-y-5">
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

          <Field
            id="preferredRoles"
            label="Roles you want next"
            optional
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

          <ChoiceGroup
            name="experienceLevel"
            label="Experience"
            columns={3}
            defaultValue={profile?.experienceLevel ?? undefined}
            choices={experienceLevels.map((level) => ({
              value: level,
              label: experienceLevelLabels[level],
            }))}
            error={errors.experienceLevel?.[0]}
          />
        </div>
      </section>

      <section id="about" aria-labelledby="about-heading" className={card}>
        <Badge asChild className="h-7 px-3 font-semibold">
          <h2 id="about-heading">About</h2>
        </Badge>
        <div className="mt-5 space-y-5">
          <Field id="location" label="Location" optional error={errors.location?.[0]}>
            <Input
              id="location"
              name="location"
              defaultValue={profile?.location ?? ""}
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
              defaultValue={profile?.bio ?? ""}
            />
          </Field>

          <Field
            id="resumeUrl"
            label="Resume link"
            optional
            hint="A Google Drive, Dropbox or personal-site link. Companies see it after your verified scores, once you have applied or taken their challenge. It never appears on your public portfolio."
            error={errors.resumeUrl?.[0]}
          >
            <Input
              id="resumeUrl"
              name="resumeUrl"
              type="url"
              inputMode="url"
              placeholder="https://"
              defaultValue={profile?.resumeUrl ?? ""}
              maxLength={300}
            />
          </Field>
        </div>
      </section>

      <SaveRow state={state} pending={pending}>
        <Button asChild variant="ghost" className="h-11 px-5 text-sm">
          <Link href="/seeker/profile">Cancel</Link>
        </Button>
      </SaveRow>
    </form>
  );
}
