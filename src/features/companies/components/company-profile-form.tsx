"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";

import { ChoiceGroup } from "@/components/forms/choice-group";
import { Field } from "@/components/forms/field";
import { NumberInput } from "@/components/forms/number-input";
import { TagInput } from "@/components/forms/tag-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { Company } from "@/features/auth/types";
import {
  commonBenefits,
  companyKindLabels,
  companyKinds,
  companySizes,
  fundingStageLabels,
  fundingStages,
  industries,
} from "@/lib/constants";
import { keepTyped } from "@/lib/keep-typed";
import { cn } from "@/lib/utils";

import { saveCompanyProfile, type CompanyFormState } from "../actions";
import { maxRounds, maxValues } from "../schemas";
import { NotesEditor } from "./notes-editor";

function Card({
  title,
  hint,
  grow,
  children,
}: {
  title: string;
  hint?: string;
  // Takes the rest of a column's height.
  grow?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex flex-col rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-7",
        grow && "flex-1",
      )}
    >
      <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <div className="mt-5 flex flex-1 flex-col gap-5">{children}</div>
    </section>
  );
}

const common = new Set<string>(commonBenefits);

export function CompanyProfileForm({ company }: { company: Company }) {
  const [state, formAction, pending] = useActionState<CompanyFormState, FormData>(
    saveCompanyProfile,
    null,
  );
  const errors = state?.errors ?? {};
  const first = (key: string) => errors[key]?.[0];

  return (
    <form onReset={keepTyped()} action={formAction} className="space-y-5 pb-24">
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Basics" hint="The first thing a candidate reads.">
          <Field id="name" label="Company name" error={first("name")}>
            <Input
              id="name"
              name="name"
              defaultValue={company.name}
              required
              maxLength={120}
            />
          </Field>
          <Field
            id="tagline"
            label="Tagline"
            hint="One line under the name."
            error={first("tagline")}
          >
            <Input
              id="tagline"
              name="tagline"
              defaultValue={company.tagline ?? ""}
              placeholder="Payments infrastructure for Indian SaaS"
              maxLength={100}
            />
          </Field>
          <Field
            id="about"
            label="About the company"
            hint="What you build, for whom, and what the team is like. Plain words."
            error={first("about")}
            className="flex flex-1 flex-col"
          >
            <Textarea
              id="about"
              name="about"
              defaultValue={company.about ?? ""}
              rows={6}
              maxLength={1200}
              className="min-h-36 flex-1"
            />
          </Field>
        </Card>

        <Card title="Company facts">
          <ChoiceGroup
            name="kind"
            label="What kind of company"
            defaultValue={company.kind ?? undefined}
            choices={companyKinds.map((kind) => ({
              value: kind,
              label: companyKindLabels[kind],
            }))}
            error={first("kind")}
          />
          <ChoiceGroup
            name="size"
            label="Company size"
            columns={3}
            defaultValue={company.size ?? undefined}
            choices={companySizes.map((size) => ({
              value: size,
              label: `${size} people`,
            }))}
            error={first("size")}
          />
          <div className="grid gap-5 sm:grid-cols-3">
            <Field id="industry" label="Industry" error={first("industry")}>
              <Select
                id="industry"
                name="industry"
                defaultValue={company.industry ?? ""}
                required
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
            <Field
              id="fundingStage"
              label="Funding"
              optional
              error={first("fundingStage")}
            >
              <Select
                id="fundingStage"
                name="fundingStage"
                defaultValue={company.fundingStage ?? ""}
                className="w-full"
              >
                <option value="">Not shared</option>
                {fundingStages.map((stage) => (
                  <option key={stage} value={stage}>
                    {fundingStageLabels[stage]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field id="foundedYear" label="Founded" optional error={first("foundedYear")}>
              <NumberInput
                id="foundedYear"
                name="foundedYear"
                kind="digits"
                defaultValue={company.foundedYear?.toString() ?? ""}
                placeholder="2019"
                maxLength={4}
              />
            </Field>
          </div>
        </Card>

        <Card
          title="Where you are"
          hint="The domain is fixed: it is what the verified mark checks."
        >
          <Field id="domain" label="Company domain">
            <Input
              id="domain"
              defaultValue={company.domain ?? ""}
              readOnly
              className="bg-muted text-muted-foreground"
            />
          </Field>
          <Field id="headquarters" label="Headquarters" error={first("headquarters")}>
            <Input
              id="headquarters"
              name="headquarters"
              defaultValue={company.headquarters ?? ""}
              placeholder="Bengaluru, India"
              required
              maxLength={80}
            />
          </Field>
          <Field
            id="offices"
            label="Other offices"
            optional
            hint="Press Enter after each city."
            error={first("offices")}
          >
            <TagInput
              id="offices"
              name="offices"
              max={8}
              defaultTags={company.offices}
              placeholder="Pune, Gurugram…"
              describedBy="offices-hint"
            />
          </Field>
        </Card>

        <Card title="Links">
          <Field
            id="website"
            label="Website"
            hint={company.domain ? `A link on ${company.domain}.` : undefined}
            error={first("website")}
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
          <Field
            id="linkedinUrl"
            label="LinkedIn page"
            optional
            error={first("linkedinUrl")}
          >
            <Input
              id="linkedinUrl"
              name="linkedinUrl"
              type="url"
              inputMode="url"
              defaultValue={company.linkedinUrl ?? ""}
              placeholder="https://linkedin.com/company/…"
              maxLength={300}
            />
          </Field>
          <Field id="xUrl" label="X (Twitter)" optional error={first("xUrl")}>
            <Input
              id="xUrl"
              name="xUrl"
              type="url"
              inputMode="url"
              defaultValue={company.xUrl ?? ""}
              placeholder="https://x.com/…"
              maxLength={300}
            />
          </Field>
        </Card>

        <Card
          title="How you hire"
          hint="Every round, first call to offer. Candidates read this before they apply."
        >
          <NotesEditor
            prefix="round"
            numbered
            max={maxRounds}
            defaultNotes={company.hiringProcess}
            titleLabel="Round"
            titlePlaceholder="Technical interview"
            detailPlaceholder="60 minutes with two engineers, on the challenge you took"
            addLabel="Add a round"
          />
          {first("hiringProcess") && (
            <p role="alert" className="text-sm text-destructive">
              {first("hiringProcess")}
            </p>
          )}
        </Card>

        {/* The values and the stack share a column, so together they run as
            long as the hiring rounds beside them. */}
        <div className="flex flex-col gap-5">
          <Card
            title="What you value"
            hint={`Up to ${maxValues}, each a name and a line.`}
          >
            <NotesEditor
              prefix="value"
              max={maxValues}
              defaultNotes={company.values}
              titleLabel="Value"
              titlePlaceholder="Write it down"
              detailPlaceholder="Decisions live in docs, not in someone's head"
              addLabel="Add a value"
            />
            {first("values") && (
              <p role="alert" className="text-sm text-destructive">
                {first("values")}
              </p>
            )}
          </Card>
          <Card
            grow
            title="Tech stack"
            hint="Languages, frameworks and tools the team works in."
          >
            <Field
              id="techStack"
              label="Tools"
              optional
              hint="Press Enter after each one."
              error={first("techStack")}
            >
              <TagInput
                id="techStack"
                name="techStack"
                defaultTags={company.techStack}
                placeholder="TypeScript, Go, Postgres…"
                describedBy="techStack-hint"
              />
            </Field>
          </Card>
        </div>

        <div className="xl:col-span-2">
          <Card title="Benefits and perks">
            <fieldset>
              <legend className="text-sm font-medium">The usual ones</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {commonBenefits.map((benefit) => (
                  <label
                    key={benefit}
                    className="flex h-10 cursor-pointer items-center rounded-full border border-border px-4 text-sm font-medium transition-colors select-none hover:border-ring/60 has-checked:border-primary has-checked:bg-accent has-checked:text-accent-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/30"
                  >
                    <input
                      type="checkbox"
                      name="benefits"
                      value={benefit}
                      defaultChecked={company.benefits.includes(benefit)}
                      className="sr-only"
                    />
                    {benefit}
                  </label>
                ))}
              </div>
            </fieldset>
            <Field
              id="benefitsOther"
              label="Anything else"
              optional
              hint="Press Enter after each one."
              error={first("benefits")}
            >
              <TagInput
                id="benefitsOther"
                name="benefits"
                max={6}
                defaultTags={company.benefits.filter((benefit) => !common.has(benefit))}
                placeholder="Annual offsite, gym membership…"
                describedBy="benefitsOther-hint"
              />
            </Field>
          </Card>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-end gap-3 px-5 py-3 sm:px-8">
          {state?.message && (
            <p role="alert" className="mr-auto text-sm text-warning-foreground">
              {state.message}
            </p>
          )}
          {Object.keys(errors).length > 0 && (
            <p role="alert" className="mr-auto text-sm text-destructive">
              Some fields need a look. They are marked above.
            </p>
          )}
          <Button asChild variant="outline" className="h-11 flex-1 px-5 sm:flex-none">
            <Link href="/recruiter/company">Cancel</Link>
          </Button>
          <Button
            type="submit"
            disabled={pending}
            className="h-11 flex-1 px-6 sm:flex-none"
          >
            {pending ? "Saving…" : "Save company page"}
          </Button>
        </div>
      </div>
    </form>
  );
}
