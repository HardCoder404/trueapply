"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { companies, companyImages, jobs, users } from "@/db/schema";
import { getCurrentUser, revalidateUser } from "@/features/auth/queries";
import { revalidateJobCache } from "@/features/jobs/cache";
import { checkCover } from "@/features/settings/cover";

import { revalidateCompanyPage } from "./cache";
import type { CompanyImageKind } from "./images";
import { companyProfileSchema, recruiterAccountSchema } from "./schemas";

export type CompanyFormState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  saved?: boolean;
} | null;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function list(formData: FormData, key: string) {
  return formData.getAll(key).filter((item): item is string => typeof item === "string");
}

// A list of notes arrives as matching lists of titles and details.
function notes(formData: FormData, prefix: string) {
  const details = list(formData, `${prefix}Detail`);
  return list(formData, `${prefix}Title`).map((title, index) => ({
    title,
    detail: details[index] ?? "",
  }));
}

async function currentRecruiter() {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  return account?.role === "recruiter" && account.company ? account : null;
}

// Everything that shows the company is redrawn: its page, every role it
// posted, and the cached account of every teammate.
async function refreshCompany(companyId: string, slug: string | null) {
  const db = getDb();
  const [roles, team] = await Promise.all([
    db.select({ slug: jobs.slug }).from(jobs).where(eq(jobs.companyId, companyId)),
    db
      .select({ clerkId: users.clerkId })
      .from(users)
      .where(eq(users.companyId, companyId)),
  ]);
  for (const role of roles) revalidateJobCache(role.slug);
  for (const member of team) revalidateUser(member.clerkId);
  if (slug) revalidateCompanyPage(slug);
  revalidatePath("/recruiter/company");
  revalidatePath("/recruiter/dashboard");
  revalidatePath("/jobs");
}

export async function saveCompanyProfile(
  _previous: CompanyFormState,
  formData: FormData,
): Promise<CompanyFormState> {
  const account = await currentRecruiter();
  if (!account?.company) return { message: "Sign in as a recruiter." };
  const company = account.company;

  const parsed = companyProfileSchema.safeParse({
    name: text(formData, "name"),
    tagline: text(formData, "tagline"),
    about: text(formData, "about"),
    kind: text(formData, "kind"),
    size: text(formData, "size"),
    industry: text(formData, "industry"),
    fundingStage: text(formData, "fundingStage"),
    foundedYear: text(formData, "foundedYear"),
    headquarters: text(formData, "headquarters"),
    offices: list(formData, "offices"),
    website: text(formData, "website"),
    linkedinUrl: text(formData, "linkedinUrl"),
    xUrl: text(formData, "xUrl"),
    benefits: list(formData, "benefits"),
    techStack: list(formData, "techStack"),
    values: notes(formData, "value"),
    hiringProcess: notes(formData, "round"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };
  const data = parsed.data;

  // The website has to sit on the company's own domain, so a verified
  // company cannot point applicants somewhere else.
  if (data.website && company.domain) {
    const host = new URL(data.website).hostname.replace(/^www\./, "");
    if (host !== company.domain && !host.endsWith(`.${company.domain}`))
      return { errors: { website: [`Use a link on ${company.domain}`] } };
  }

  await getDb()
    .update(companies)
    .set({
      name: data.name,
      tagline: data.tagline,
      about: data.about,
      kind: data.kind,
      size: data.size,
      industry: data.industry,
      fundingStage: data.fundingStage,
      foundedYear: data.foundedYear,
      headquarters: data.headquarters,
      offices: data.offices,
      website: data.website,
      linkedinUrl: data.linkedinUrl,
      xUrl: data.xUrl,
      benefits: data.benefits,
      techStack: data.techStack,
      values: data.values,
      hiringProcess: data.hiringProcess,
    })
    .where(eq(companies.id, company.id));

  await refreshCompany(company.id, company.slug);
  redirect("/recruiter/company?saved=1");
}

export async function saveCompanyImage(
  formData: FormData,
): Promise<{ message: string } | null> {
  const account = await currentRecruiter();
  if (!account?.company) return { message: "Sign in as a recruiter." };

  const kind: CompanyImageKind = text(formData, "kind") === "cover" ? "cover" : "logo";
  const file = formData.get("image");
  if (!(file instanceof File)) return { message: "Pick an image first." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = checkCover(file.type, bytes);
  if (problem) return { message: problem };

  const image = {
    mime: file.type,
    data: Buffer.from(bytes).toString("base64"),
    updatedAt: new Date(),
  };
  const db = getDb();
  await db.batch([
    db
      .insert(companyImages)
      .values({ companyId: account.company.id, kind, ...image })
      .onConflictDoUpdate({
        target: [companyImages.companyId, companyImages.kind],
        set: image,
      }),
    db
      .update(companies)
      .set(
        kind === "logo"
          ? { logoUpdatedAt: image.updatedAt }
          : { coverUpdatedAt: image.updatedAt },
      )
      .where(eq(companies.id, account.company.id)),
  ]);
  await refreshCompany(account.company.id, account.company.slug);
  return null;
}

export async function removeCompanyImage(
  kind: CompanyImageKind,
): Promise<{ message: string } | null> {
  const account = await currentRecruiter();
  if (!account?.company) return { message: "Sign in as a recruiter." };

  const db = getDb();
  await db.batch([
    db
      .delete(companyImages)
      .where(
        and(
          eq(companyImages.companyId, account.company.id),
          eq(companyImages.kind, kind),
        ),
      ),
    db
      .update(companies)
      .set(kind === "logo" ? { logoUpdatedAt: null } : { coverUpdatedAt: null })
      .where(eq(companies.id, account.company.id)),
  ]);
  await refreshCompany(account.company.id, account.company.slug);
  return null;
}

// The recruiter's own name and role at the company.
export async function saveRecruiterAccount(
  _previous: CompanyFormState,
  formData: FormData,
): Promise<CompanyFormState> {
  const account = await currentRecruiter();
  if (!account) return { message: "Sign in as a recruiter." };

  const parsed = recruiterAccountSchema.safeParse({
    name: text(formData, "name"),
    jobTitle: text(formData, "jobTitle"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  await getDb()
    .update(users)
    .set({ name: parsed.data.name, jobTitle: parsed.data.jobTitle })
    .where(eq(users.id, account.id));
  revalidateUser(account.clerkId);
  if (parsed.data.name !== account.name) {
    const [firstName, ...rest] = parsed.data.name.split(/\s+/);
    const client = await clerkClient();
    await client.users.updateUser(account.clerkId, {
      firstName,
      lastName: rest.join(" ") || undefined,
    });
  }
  if (account.company?.slug) revalidateCompanyPage(account.company.slug);
  revalidatePath("/recruiter/settings");
  return { saved: true };
}
