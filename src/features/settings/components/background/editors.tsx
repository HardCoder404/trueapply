"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";

import { Field } from "@/components/forms/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  employmentTypes,
  workplaceTypes,
  type EducationEntry,
  type ExperienceEntry,
  type ProjectEntry,
} from "@/db/schema";

import { employmentLabels, workplaceLabels } from "../../background";
import {
  removeProjectShot,
  saveEducation,
  saveExperience,
  saveProject,
  saveProjectShot,
} from "../../background-actions";
import { coverTypes } from "../../cover";
import { EntryDialog, type Errors } from "./entry-dialog";
import { MonthField } from "./month-field";
import { OrgField } from "./org-field";

const wide = "sm:col-span-2";

function Check({
  name,
  label,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={`${wide} flex min-h-11 items-center gap-3 text-sm font-medium`}>
      <input
        type="checkbox"
        name={name}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-[var(--color-primary)]"
      />
      {label}
    </label>
  );
}

function Skills({ value, error }: { value: string[]; error?: string }) {
  return (
    <Field
      id="skills"
      label="Skills"
      optional
      hint="Separate them with commas, like React, Node.js, Docker"
      error={error}
      className={wide}
    >
      <Input id="skills" name="skills" defaultValue={value.join(", ")} />
    </Field>
  );
}

function ExperienceFields({
  entry,
  errors,
}: {
  entry?: ExperienceEntry;
  errors: Errors;
}) {
  const [current, setCurrent] = useState(entry ? entry.end === null : false);
  return (
    <>
      <Field id="title" label="Title" error={errors.title} className={wide}>
        <Input
          id="title"
          name="title"
          defaultValue={entry?.title}
          placeholder="Software Engineer"
          required
        />
      </Field>
      <Field id="company" label="Company" error={errors.company}>
        <OrgField
          kind="company"
          id="company"
          name="company"
          defaultValue={entry?.company}
          defaultDomain={entry?.domain}
          placeholder="Search or type a company"
          invalid={Boolean(errors.company)}
        />
      </Field>
      <Field id="type" label="Kind of role" error={errors.type}>
        <Select
          id="type"
          name="type"
          defaultValue={entry?.type ?? "full_time"}
          className="w-full"
        >
          {employmentTypes.map((type) => (
            <option key={type} value={type}>
              {employmentLabels[type]}
            </option>
          ))}
        </Select>
      </Field>
      <Field id="location" label="Location" optional error={errors.location}>
        <Input
          id="location"
          name="location"
          defaultValue={entry?.location ?? ""}
          placeholder="Gurugram, Haryana"
        />
      </Field>
      <Field id="workplace" label="Workplace" optional error={errors.workplace}>
        <Select
          id="workplace"
          name="workplace"
          defaultValue={entry?.workplace ?? ""}
          className="w-full"
        >
          <option value="">Not saying</option>
          {workplaceTypes.map((type) => (
            <option key={type} value={type}>
              {workplaceLabels[type]}
            </option>
          ))}
        </Select>
      </Field>
      <Check
        name="current"
        label="I work here now"
        checked={current}
        onChange={setCurrent}
      />
      <MonthField
        name="start"
        label="Started"
        defaultValue={entry?.start ?? null}
        error={errors.start}
      />
      <MonthField
        name="end"
        label="Ended"
        defaultValue={entry?.end ?? null}
        disabled={current}
        error={errors.end}
      />
      <Field
        id="description"
        label="What you did"
        optional
        hint="One point per line works well."
        error={errors.description}
        className={wide}
      >
        <Textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={entry?.description ?? ""}
          placeholder="Built an internal LLM benchmarking platform with Next.js and Redis…"
        />
      </Field>
      <Skills value={entry?.skills ?? []} error={errors.skills} />
    </>
  );
}

export function ExperienceEditor({
  entry,
  label,
}: {
  entry?: ExperienceEntry;
  label?: string;
}) {
  return (
    <EntryDialog
      label={label}
      kind="experience"
      id={entry?.id}
      noun="experience"
      title={entry ? "Edit experience" : "Add experience"}
      description="A role you held. Companies read it as your own account of your work."
      action={saveExperience}
      fields={(errors) => <ExperienceFields entry={entry} errors={errors} />}
    />
  );
}

export function EducationEditor({
  entry,
  label,
}: {
  entry?: EducationEntry;
  label?: string;
}) {
  return (
    <EntryDialog
      label={label}
      kind="education"
      id={entry?.id}
      noun="education"
      title={entry ? "Edit education" : "Add education"}
      description="Your college or school. At least one is needed for a complete profile."
      action={saveEducation}
      fields={(errors) => (
        <>
          <Field
            id="school"
            label="School or college"
            error={errors.school}
            className={wide}
          >
            <OrgField
              kind="school"
              id="school"
              name="school"
              defaultValue={entry?.school}
              defaultDomain={entry?.domain}
              placeholder="Search or type a college or school"
              invalid={Boolean(errors.school)}
            />
          </Field>
          <Field id="degree" label="Degree or class" error={errors.degree}>
            <Input
              id="degree"
              name="degree"
              defaultValue={entry?.degree}
              placeholder="BTech"
              required
            />
          </Field>
          <Field id="field" label="Field of study" optional error={errors.field}>
            <Input
              id="field"
              name="field"
              defaultValue={entry?.field ?? ""}
              placeholder="Computer Science"
            />
          </Field>
          <MonthField
            name="start"
            label="Started"
            optional
            defaultValue={entry?.start ?? null}
            error={errors.start}
          />
          <MonthField
            name="end"
            label="Finished, or expected"
            optional
            defaultValue={entry?.end ?? null}
            error={errors.end}
          />
          <Field id="grade" label="Grade" optional error={errors.grade}>
            <Input
              id="grade"
              name="grade"
              defaultValue={entry?.grade ?? ""}
              placeholder="9.4 CGPA or 92%"
            />
          </Field>
          <Field
            id="description"
            label="Notes"
            optional
            hint="Clubs, awards, a thesis."
            error={errors.description}
            className={wide}
          >
            <Textarea
              id="description"
              name="description"
              rows={3}
              defaultValue={entry?.description ?? ""}
            />
          </Field>
        </>
      )}
    />
  );
}

function ProjectFields({ entry, errors }: { entry?: ProjectEntry; errors: Errors }) {
  const [current, setCurrent] = useState(
    entry ? Boolean(entry.start) && entry.end === null : false,
  );
  return (
    <>
      <Field id="name" label="Project name" error={errors.name} className={wide}>
        <Input
          id="name"
          name="name"
          defaultValue={entry?.name}
          placeholder="Agent Studio"
          required
        />
      </Field>
      <Check
        name="current"
        label="Still working on it"
        checked={current}
        onChange={setCurrent}
      />
      <MonthField
        name="start"
        label="Started"
        optional
        defaultValue={entry?.start ?? null}
        error={errors.start}
      />
      <MonthField
        name="end"
        label="Finished"
        optional
        defaultValue={entry?.end ?? null}
        disabled={current}
        error={errors.end}
      />
      <Field
        id="description"
        label="What it does"
        optional
        error={errors.description}
        className={wide}
      >
        <Textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={entry?.description ?? ""}
          placeholder="A visual builder and debugger for AI agent workflows…"
        />
      </Field>
      <Field id="url" label="Live link" optional error={errors.url}>
        <Input
          id="url"
          name="url"
          type="url"
          defaultValue={entry?.url ?? ""}
          placeholder="https://"
        />
      </Field>
      <Field id="repoUrl" label="Code link" optional error={errors.repoUrl}>
        <Input
          id="repoUrl"
          name="repoUrl"
          type="url"
          defaultValue={entry?.repoUrl ?? ""}
          placeholder="https://github.com/…"
        />
      </Field>
      <Skills value={entry?.skills ?? []} error={errors.skills} />
    </>
  );
}

export function ProjectEditor({
  entry,
  shot,
  label,
}: {
  entry?: ProjectEntry;
  shot?: string | null;
  label?: string;
}) {
  return (
    <EntryDialog
      label={label}
      kind="projects"
      id={entry?.id}
      noun="project"
      title={entry ? "Edit project" : "Add project"}
      description="Something you built. A live link or the code makes it easy to check."
      action={saveProject}
      fields={(errors) => <ProjectFields entry={entry} errors={errors} />}
      extra={
        entry ? (
          <ShotPicker projectId={entry.id} shot={shot ?? null} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Save the project first, then add a screenshot from here.
          </p>
        )
      }
    />
  );
}

const shotSize = { width: 1200, height: 675 };

async function resize(file: File) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = shotSize.width;
  canvas.height = shotSize.height;
  const scale = Math.max(canvas.width / bitmap.width, canvas.height / bitmap.height);
  const width = bitmap.width * scale;
  const height = bitmap.height * scale;
  canvas
    .getContext("2d")
    ?.drawImage(
      bitmap,
      (canvas.width - width) / 2,
      (canvas.height - height) / 2,
      width,
      height,
    );
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
}

// A screenshot for a saved project, uploaded on its own as soon as it is picked.
function ShotPicker({ projectId, shot }: { projectId: string; shot: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File | undefined) {
    if (!file) return;
    startTransition(async () => {
      try {
        const image = await resize(file);
        if (!image) throw new Error("The browser could not encode the image.");
        const data = new FormData();
        data.set("projectId", projectId);
        data.set("shot", new File([image], "shot.jpg", { type: "image/jpeg" }));
        setMessage((await saveProjectShot(data))?.message ?? null);
      } catch {
        setMessage("That file could not be read as an image.");
      }
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-4">
      <span className="relative grid aspect-video w-36 shrink-0 place-items-center overflow-hidden rounded-xl bg-secondary text-muted-foreground">
        {shot ? (
          <Image
            src={shot}
            alt=""
            fill
            unoptimized
            sizes="144px"
            className="object-cover"
          />
        ) : (
          <ImagePlus className="size-5" aria-hidden />
        )}
      </span>
      <div className="min-w-0 flex-1 space-y-2">
        <p className="text-sm font-semibold">Screenshot</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-medium hover:bg-secondary disabled:opacity-60"
          >
            <ImagePlus className="size-4" aria-hidden />
            {pending ? "Saving…" : shot ? "Change" : "Add screenshot"}
          </button>
          {shot && (
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                startTransition(async () =>
                  setMessage((await removeProjectShot(projectId))?.message ?? null),
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted-foreground hover:text-destructive disabled:opacity-60"
            >
              <Trash2 className="size-4" aria-hidden />
              Remove
            </button>
          )}
        </div>
        {message && (
          <p role="alert" className="text-sm text-warning-foreground">
            {message}
          </p>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={coverTypes.join(",")}
        aria-label="Project screenshot"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          upload(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </div>
  );
}
