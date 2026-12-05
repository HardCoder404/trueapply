"use client";

import { useActionState } from "react";

import { ChoiceGroup } from "@/components/forms/choice-group";
import { Field } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Company, User } from "@/features/auth/types";
import { companySizes, industries } from "@/lib/constants";
import { keepTyped } from "@/lib/keep-typed";

import { saveRecruiterSettings, type SettingsState } from "../actions";
import { SaveRow } from "./save-row";

export function RecruiterSettingsForm({
  user,
  company,
}: {
  user: User;
  company: Company;
}) {
  const [state, formAction, pending] = useActionState<SettingsState, FormData>(
    saveRecruiterSettings,
    null,
  );
  const errors = state?.errors ?? {};

  return (
    <form onReset={keepTyped()} action={formAction} className="space-y-6">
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

      <Field id="companyName" label="Company" error={errors.companyName?.[0]}>
        <Input
          id="companyName"
          name="companyName"
          defaultValue={company.name}
          autoComplete="organization"
          required
          maxLength={120}
        />
      </Field>

      <Field
        id="companyDomain"
        label="Company domain"
        hint={
          company.verified
            ? "Verified against your sign-up email. Contact us to change it."
            : "Locked after sign-up so the verified mark cannot be gamed."
        }
      >
        <Input
          id="companyDomain"
          defaultValue={company.domain ?? ""}
          readOnly
          className="bg-muted text-muted-foreground"
        />
      </Field>

      <Field
        id="about"
        label="What the company does"
        hint="Two or three lines in plain words. Shown on every role you post."
        error={errors.about?.[0]}
      >
        <Textarea
          id="about"
          name="about"
          defaultValue={company.about ?? ""}
          rows={4}
          maxLength={600}
          placeholder="We build billing infrastructure for SaaS teams in India."
        />
      </Field>

      <Field
        id="website"
        label="Website"
        hint={company.domain ? `A link on ${company.domain}.` : undefined}
        error={errors.website?.[0]}
      >
        <Input
          id="website"
          name="website"
          type="url"
          inputMode="url"
          defaultValue={company.website ?? ""}
          placeholder={company.domain ? `https://${company.domain}` : "https://"}
          maxLength={300}
        />
      </Field>

      <div className="grid gap-6 sm:grid-cols-[1fr_12rem]">
        <Field id="headquarters" label="Headquarters" error={errors.headquarters?.[0]}>
          <Input
            id="headquarters"
            name="headquarters"
            defaultValue={company.headquarters ?? ""}
            placeholder="Bengaluru, India"
            maxLength={80}
          />
        </Field>
        <Field id="foundedYear" label="Founded" error={errors.foundedYear?.[0]}>
          <Input
            id="foundedYear"
            name="foundedYear"
            inputMode="numeric"
            defaultValue={company.foundedYear ?? ""}
            placeholder="2019"
            maxLength={4}
          />
        </Field>
      </div>

      <ChoiceGroup
        name="companySize"
        label="Company size"
        columns={3}
        defaultValue={company.size ?? undefined}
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
        defaultValue={company.industry ?? undefined}
        choices={industries.map((industry) => ({ value: industry, label: industry }))}
        error={errors.industry?.[0]}
      />

      <SaveRow state={state} pending={pending} />
    </form>
  );
}
