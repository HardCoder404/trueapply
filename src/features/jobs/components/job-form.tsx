"use client";

import { ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";

import { ChoiceGroup } from "@/components/forms/choice-group";
import { NumberInput } from "@/components/forms/number-input";
import { SegmentedChoice } from "@/components/forms/segmented-choice";
import { Field } from "@/components/forms/field";
import { TagInput } from "@/components/forms/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CityField } from "@/features/places/components/city-field";
import {
  employmentTypeLabels,
  employmentTypes,
  workplaceLabels,
  workplaceTypes,
} from "@/lib/constants";
import { inrToLakhs, toDateInputValue } from "@/lib/format";
import { keepTyped } from "@/lib/keep-typed";

import { saveJob, type JobFormState } from "../actions";
import type { Job } from "../types";

export function JobForm({ job }: { job?: Job }) {
  const [state, formAction, pending] = useActionState<JobFormState, FormData>(
    saveJob,
    null,
  );
  const errors = state?.errors ?? {};
  const [minDeadline] = useState(() =>
    toDateInputValue(new Date(Date.now() + 86_400_000)),
  );

  return (
    <form onReset={keepTyped()} action={formAction} className="space-y-6">
      {job && <input type="hidden" name="jobId" value={job.id} />}

      <Field id="title" label="Role title" error={errors.title?.[0]}>
        <Input
          id="title"
          name="title"
          defaultValue={job?.title}
          placeholder="Senior Frontend Engineer"
          required
          maxLength={100}
        />
      </Field>

      <Field
        id="description"
        label="Description"
        hint="What the person will actually do, the stack, the team, and how you interview. Specific postings score higher."
        error={errors.description?.[0]}
      >
        <Textarea
          id="description"
          name="description"
          defaultValue={job?.description}
          rows={10}
          required
          minLength={120}
          maxLength={8000}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-2">
        <Field
          id="salaryMinLakhs"
          label="Salary from (₹ lakhs / year)"
          error={errors.salaryMinLakhs?.[0]}
        >
          <NumberInput
            id="salaryMinLakhs"
            name="salaryMinLakhs"
            kind="decimal"
            max={1000}
            defaultValue={job ? inrToLakhs(job.salaryMin) : ""}
            placeholder="12"
            required
          />
        </Field>
        <Field
          id="salaryMaxLakhs"
          label="Salary to (₹ lakhs / year)"
          error={errors.salaryMaxLakhs?.[0]}
        >
          <NumberInput
            id="salaryMaxLakhs"
            name="salaryMaxLakhs"
            kind="decimal"
            max={1000}
            defaultValue={job ? inrToLakhs(job.salaryMax) : ""}
            placeholder="18"
            required
          />
        </Field>
      </div>

      <ChoiceGroup
        name="employmentType"
        label="Kind of role"
        columns={3}
        defaultValue={job?.employmentType ?? "full_time"}
        choices={employmentTypes.map((type) => ({
          value: type,
          label: employmentTypeLabels[type],
        }))}
        error={errors.employmentType?.[0]}
      />

      <div className="grid gap-6 sm:grid-cols-2">
        <Field id="location" label="Location" error={errors.location?.[0]}>
          <CityField
            id="location"
            name="location"
            defaultValue={job?.location}
            placeholder="Bengaluru"
            withCountry={false}
            required
          />
        </Field>
        <div className="space-y-2">
          <p id="workplace-label" className="text-sm font-medium">
            Workplace
          </p>
          <SegmentedChoice
            name="workplace"
            labelledBy="workplace-label"
            defaultValue={job?.workplace ?? "on_site"}
            choices={workplaceTypes.map((type) => ({
              value: type,
              label: workplaceLabels[type],
            }))}
          />
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <Field
          id="experienceMin"
          label="Experience from (years)"
          error={errors.experienceMin?.[0]}
        >
          <NumberInput
            id="experienceMin"
            name="experienceMin"
            kind="digits"
            max={30}
            defaultValue={job?.experienceMin ?? ""}
            placeholder="0 for freshers"
          />
        </Field>
        <Field
          id="experienceMax"
          label="Experience to (years)"
          optional
          error={errors.experienceMax?.[0]}
        >
          <NumberInput
            id="experienceMax"
            name="experienceMax"
            kind="digits"
            max={40}
            defaultValue={job?.experienceMax ?? ""}
            placeholder="No limit"
          />
        </Field>
        <Field id="openings" label="Openings" error={errors.openings?.[0]}>
          <NumberInput
            id="openings"
            name="openings"
            kind="digits"
            max={100}
            defaultValue={job?.openings ?? 1}
            placeholder="1"
          />
        </Field>
        <Field id="department" label="Team" optional error={errors.department?.[0]}>
          <Input
            id="department"
            name="department"
            defaultValue={job?.department ?? ""}
            placeholder="Engineering"
            maxLength={60}
          />
        </Field>
      </div>

      <Field
        id="skills"
        label="Skills"
        hint="Press Enter or comma after each one. Candidates will be challenged on these."
        error={errors.skills?.[0]}
      >
        <TagInput
          id="skills"
          name="skills"
          placeholder="React, Postgres…"
          max={15}
          defaultTags={job?.skills}
          describedBy="skills-hint"
        />
      </Field>

      <Field
        id="deadline"
        label="Application deadline"
        hint="Between a week and two months keeps the score high."
        error={errors.deadline?.[0]}
      >
        <Input
          id="deadline"
          name="deadline"
          type="date"
          min={minDeadline}
          defaultValue={job ? toDateInputValue(job.deadline) : ""}
          required
          suppressHydrationWarning
          className="w-fit"
        />
      </Field>

      {state?.message && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {state.message}
        </p>
      )}

      <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row">
        <Button
          type="submit"
          name="intent"
          value="publish"
          disabled={pending}
          className="h-11 px-5 text-sm"
        >
          {pending
            ? "Scoring…"
            : job?.status === "open"
              ? "Save and rescore"
              : "Publish role"}
          <ArrowRight data-icon="inline-end" />
        </Button>
        {job?.status !== "open" && (
          <Button
            type="submit"
            name="intent"
            value="draft"
            variant="outline"
            disabled={pending}
            className="h-11 px-5 text-sm"
          >
            Save as draft
          </Button>
        )}
      </div>
    </form>
  );
}
