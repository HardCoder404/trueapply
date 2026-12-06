"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { z } from "zod";

import { getDb } from "@/db";
import { projectShots, seekerProfiles, type ProjectEntry } from "@/db/schema";
import { getCurrentUser, revalidateUser } from "@/features/auth/queries";
import { revalidatePortfolio } from "@/features/challenges/cache";

import {
  educationSchema,
  experienceSchema,
  maxEntries,
  projectSchema,
  type Background,
} from "./background";
import { checkCover } from "./cover";

export type EntryState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  saved?: number;
} | null;

type Kind = keyof Background;

const schemas = {
  experience: experienceSchema,
  education: educationSchema,
  projects: projectSchema,
} satisfies Record<Kind, z.ZodType>;

const fields: Record<Kind, string[]> = {
  experience: [
    "title",
    "company",
    "domain",
    "type",
    "location",
    "workplace",
    "start",
    "current",
    "end",
    "description",
    "skills",
  ],
  education: [
    "school",
    "domain",
    "degree",
    "field",
    "start",
    "end",
    "grade",
    "description",
  ],
  projects: [
    "name",
    "start",
    "current",
    "end",
    "description",
    "url",
    "repoUrl",
    "skills",
  ],
};

const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function currentSeeker() {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  return account?.role === "seeker" ? account : null;
}

// Read straight from the table, not the cached account, so two quick saves
// never write over each other's entry.
async function loadBackground(userId: string): Promise<Background> {
  const [row] = await getDb()
    .select({
      experience: seekerProfiles.experience,
      education: seekerProfiles.education,
      projects: seekerProfiles.projects,
    })
    .from(seekerProfiles)
    .where(eq(seekerProfiles.userId, userId))
    .limit(1);
  return row ?? { experience: [], education: [], projects: [] };
}

async function store(
  account: { id: string; clerkId: string; handle: string | null },
  values: Partial<Background>,
) {
  await getDb()
    .insert(seekerProfiles)
    .values({ userId: account.id, ...values })
    .onConflictDoUpdate({ target: seekerProfiles.userId, set: values });
  revalidateUser(account.clerkId);
  revalidatePath("/seeker/profile");
  revalidatePath("/seeker/profile/edit");
  revalidatePath("/seeker/dashboard");
  revalidatePortfolio(account.handle);
  if (account.handle) revalidatePath(`/u/${account.handle}`);
}

function read(formData: FormData, kind: Kind) {
  return Object.fromEntries(
    fields[kind]
      .map((key) => [key, formData.get(key)] as const)
      .filter(([, value]) => typeof value === "string"),
  );
}

// Adds an entry, or replaces the one whose id the form carries.
async function saveEntry(kind: Kind, formData: FormData): Promise<EntryState> {
  const account = await currentSeeker();
  if (!account) return { message: "Sign in as a job seeker." };

  const parsed = schemas[kind].safeParse(read(formData, kind));
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      (errors[key] ??= []).push(issue.message);
    }
    return { errors };
  }

  const background = await loadBackground(account.id);
  const list = background[kind] as Array<{ id: string }>;
  const asked = formData.get("id");
  const id = typeof asked === "string" && uuid.test(asked) ? asked : null;
  const existing = id ? list.find((entry) => entry.id === id) : undefined;
  if (id && !existing) return { message: "That entry is gone. Reload the page." };
  if (!existing && list.length >= maxEntries)
    return { message: `You can add up to ${maxEntries}. Remove an old one first.` };

  const entry = {
    // A screenshot belongs to the project, so editing the text keeps it.
    ...(kind === "projects"
      ? { shotAt: (existing as ProjectEntry | undefined)?.shotAt ?? null }
      : {}),
    ...parsed.data,
    id: existing?.id ?? crypto.randomUUID(),
  };
  const next = existing
    ? list.map((item) => (item.id === entry.id ? entry : item))
    : [...list, entry];
  await store(account, { [kind]: next });
  return { saved: Date.now() };
}

export async function saveExperience(_previous: EntryState, formData: FormData) {
  return saveEntry("experience", formData);
}

export async function saveEducation(_previous: EntryState, formData: FormData) {
  return saveEntry("education", formData);
}

export async function saveProject(_previous: EntryState, formData: FormData) {
  return saveEntry("projects", formData);
}

export async function deleteEntry(formData: FormData) {
  const account = await currentSeeker();
  const kind = formData.get("kind");
  const id = formData.get("id");
  if (!account || typeof id !== "string" || !uuid.test(id)) return;
  if (kind !== "experience" && kind !== "education" && kind !== "projects") return;

  const background = await loadBackground(account.id);
  const list = background[kind] as Array<{ id: string }>;
  if (!list.some((entry) => entry.id === id)) return;
  await store(account, { [kind]: list.filter((entry) => entry.id !== id) });
  if (kind === "projects")
    await getDb()
      .delete(projectShots)
      .where(and(eq(projectShots.userId, account.id), eq(projectShots.projectId, id)));
}

export type ShotState = { message: string } | null;

// A project's screenshot, resized in the browser like the cover.
export async function saveProjectShot(formData: FormData): Promise<ShotState> {
  const account = await currentSeeker();
  if (!account) return { message: "Sign in as a job seeker." };
  const projectId = formData.get("projectId");
  const file = formData.get("shot");
  if (typeof projectId !== "string" || !uuid.test(projectId))
    return { message: "Save the project first." };
  if (!(file instanceof File)) return { message: "Pick an image first." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = checkCover(file.type, bytes);
  if (problem) return { message: problem };

  const { projects } = await loadBackground(account.id);
  if (!projects.some((project) => project.id === projectId))
    return { message: "That project is gone. Reload the page." };

  const updatedAt = new Date();
  const shot = {
    mime: file.type,
    data: Buffer.from(bytes).toString("base64"),
    updatedAt,
  };
  await getDb()
    .insert(projectShots)
    .values({ userId: account.id, projectId, ...shot })
    .onConflictDoUpdate({
      target: [projectShots.userId, projectShots.projectId],
      set: shot,
    });
  await store(account, {
    projects: projects.map((project) =>
      project.id === projectId ? { ...project, shotAt: updatedAt.getTime() } : project,
    ),
  });
  return null;
}

export async function removeProjectShot(projectId: string): Promise<ShotState> {
  const account = await currentSeeker();
  if (!account) return { message: "Sign in as a job seeker." };
  if (!uuid.test(projectId)) return null;
  const { projects } = await loadBackground(account.id);
  await getDb()
    .delete(projectShots)
    .where(
      and(eq(projectShots.userId, account.id), eq(projectShots.projectId, projectId)),
    );
  await store(account, {
    projects: projects.map((project) =>
      project.id === projectId ? { ...project, shotAt: null } : project,
    ),
  });
  return null;
}
