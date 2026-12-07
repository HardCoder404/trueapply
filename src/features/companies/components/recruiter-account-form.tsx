"use client";

import { useActionState } from "react";

import { Field } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { SaveRow } from "@/features/settings/components/save-row";
import { keepTyped } from "@/lib/keep-typed";

import { saveRecruiterAccount, type CompanyFormState } from "../actions";

// The recruiter's own name and role, which candidates see on the company page
// and beside every message about their application.
export function RecruiterAccountForm({
  name,
  jobTitle,
}: {
  name: string;
  jobTitle: string | null;
}) {
  const [state, formAction, pending] = useActionState<CompanyFormState, FormData>(
    saveRecruiterAccount,
    null,
  );
  const errors = state?.errors ?? {};

  return (
    <form
      onReset={keepTyped()}
      action={formAction}
      className="flex flex-1 flex-col gap-5"
    >
      <Field id="name" label="Your name" error={errors.name?.[0]}>
        <Input
          id="name"
          name="name"
          defaultValue={name}
          autoComplete="name"
          required
          maxLength={80}
        />
      </Field>
      <Field
        id="jobTitle"
        label="Your role there"
        hint="Shown on the company page under Hiring team."
        error={errors.jobTitle?.[0]}
      >
        <Input
          id="jobTitle"
          name="jobTitle"
          defaultValue={jobTitle ?? ""}
          placeholder="Talent partner"
          autoComplete="organization-title"
          required
          maxLength={80}
        />
      </Field>
      <div className="mt-auto pt-2">
        <SaveRow state={state} pending={pending} />
      </div>
    </form>
  );
}
