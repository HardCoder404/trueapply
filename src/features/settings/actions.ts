"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { companies, profileCovers, seekerProfiles, users } from "@/db/schema";
import { getCurrentUser, revalidateUser } from "@/features/auth/queries";
import { revalidatePortfolio } from "@/features/challenges/cache";
import { syncSeekerIndex } from "@/features/talent/index-seekers";
import { phoneDigits } from "@/lib/phone";

import { checkCover } from "./cover";
import { phone, recruiterSettingsSchema, seekerProfileSchema } from "./schemas";
import { phoneVerifiedAt, verifiedPhones } from "./verified-phone";

export type SettingsState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
  saved?: boolean;
} | null;

export type PhoneState = { phone?: string; message?: string };

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

// The added links arrive as matching lists of names and addresses.
function pairs(formData: FormData) {
  const labels = formData.getAll("linkLabel");
  return formData.getAll("linkUrl").map((url, index) => ({
    label: String(labels[index] ?? ""),
    url: String(url).trim(),
  }));
}

async function syncClerkName(clerkId: string, name: string) {
  const [firstName, ...rest] = name.split(/\s+/);
  const client = await clerkClient();
  await client.users.updateUser(clerkId, {
    firstName,
    lastName: rest.join(" ") || undefined,
  });
}

// Saves what the profile says about the seeker, then goes back to the
// read-only page. Visibility and email choices are saved from settings.
export async function saveSeekerProfile(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  if (!account || account.role !== "seeker")
    return { message: "Sign in as a job seeker." };

  const parsed = seekerProfileSchema.safeParse({
    name: text(formData, "name"),
    headline: text(formData, "headline"),
    currentPosition: text(formData, "currentPosition"),
    bio: text(formData, "bio"),
    skills: formData.getAll("skills").filter((s): s is string => typeof s === "string"),
    location: text(formData, "location"),
    experienceLevel: text(formData, "experienceLevel"),
    noticePeriod: text(formData, "noticePeriod"),
    workMode: text(formData, "workMode"),
    preferredRoles: formData
      .getAll("preferredRoles")
      .filter((s): s is string => typeof s === "string"),
    websiteUrl: text(formData, "websiteUrl").trim(),
    githubUrl: text(formData, "githubUrl").trim(),
    linkedinUrl: text(formData, "linkedinUrl").trim(),
    xUrl: text(formData, "xUrl").trim(),
    links: pairs(formData),
    resumeUrl: text(formData, "resumeUrl").trim(),
    phone: text(formData, "phone"),
    // A switch that is off is simply missing from the form data.
    whatsapp: formData.get("whatsapp") === "on",
    shareEmail: formData.get("shareEmail") === "on",
    currentCtc: text(formData, "currentCtc").trim(),
    expectedCtc: text(formData, "expectedCtc").trim(),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const data = parsed.data;
  // A number is kept only once a code texted to it came back.
  const verifiedAt = data.phone
    ? await phoneVerifiedAt(data.phone, account.seekerProfile)
    : null;
  if (data.phone && !verifiedAt)
    return { errors: { phone: ["Verify this number first: tap Send OTP"] } };

  const values = { ...profileValues(data), phoneVerifiedAt: verifiedAt };
  const db = getDb();
  await db.batch([
    db.update(users).set({ name: data.name }).where(eq(users.id, account.id)),
    db
      .insert(seekerProfiles)
      .values({ userId: account.id, ...values })
      .onConflictDoUpdate({ target: seekerProfiles.userId, set: values }),
  ]);
  revalidateUser(account.clerkId);
  if (data.name !== account.name) await syncClerkName(account.clerkId, data.name);
  await syncSeekerIndex(account.id);

  revalidatePath("/seeker/dashboard");
  revalidatePath("/seeker/profile");
  revalidatePortfolio(account.handle);
  revalidatePath(`/u/${account.handle}`);
  redirect("/seeker/profile?saved=1");
}

// Called once Clerk has checked the code texted to the number. The number is
// saved straight away, so it stays verified even if the rest of the form is
// never saved, and any other number on the account is let go.
export async function keepVerifiedPhone(typed: string): Promise<PhoneState> {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  if (!account || account.role !== "seeker")
    return { message: "Sign in as a job seeker." };

  const parsed = phone.safeParse(typed);
  const number = parsed.success ? parsed.data : null;
  if (!number) return { message: "Check the number and its country code." };

  const proved = (await verifiedPhones()).find(
    (verified) => verified.phoneNumber === phoneDigits(number),
  );
  if (!proved) return { message: "This number is not verified yet. Send a new code." };

  const values = { phone: number, phoneVerifiedAt: new Date() };
  await getDb()
    .insert(seekerProfiles)
    .values({ userId: account.id, ...values })
    .onConflictDoUpdate({ target: seekerProfiles.userId, set: values });

  // One number per account. The old ones go so they can be used elsewhere;
  // if Clerk refuses one, it is simply left there.
  const client = await clerkClient();
  const user = await client.users.getUser(account.clerkId);
  await Promise.allSettled(
    user.phoneNumbers
      .filter((other) => other.id !== proved.id)
      .map((other) => client.phoneNumbers.deletePhoneNumber(other.id)),
  );

  revalidateUser(account.clerkId);
  await syncSeekerIndex(account.id);
  revalidatePath("/seeker/dashboard");
  revalidatePath("/seeker/profile");
  revalidatePortfolio(account.handle);
  revalidatePath(`/u/${account.handle}`);
  return { phone: number };
}

function profileValues(data: z.infer<typeof seekerProfileSchema>) {
  return {
    headline: data.headline,
    currentPosition: data.currentPosition,
    bio: data.bio,
    skills: data.skills,
    location: data.location,
    experienceLevel: data.experienceLevel,
    noticePeriod: data.noticePeriod,
    workMode: data.workMode,
    preferredRoles: data.preferredRoles,
    websiteUrl: data.websiteUrl,
    githubUrl: data.githubUrl,
    linkedinUrl: data.linkedinUrl,
    xUrl: data.xUrl,
    links: data.links,
    resumeUrl: data.resumeUrl,
    phone: data.phone,
    whatsapp: data.whatsapp,
    shareEmail: data.shareEmail,
    currentCtc: data.currentCtc,
    expectedCtc: data.expectedCtc,
  };
}

// Saves who may find the seeker and which emails they still want.
export async function saveSeekerPreferences(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  if (!account || account.role !== "seeker")
    return { message: "Sign in as a job seeker." };

  // A switch that is off is simply missing from the form data.
  const preferences = {
    discoverable: formData.get("discoverable") === "on",
    emailUpdates: formData.get("emailUpdates") === "on",
    emailInvites: formData.get("emailInvites") === "on",
  };
  await getDb()
    .insert(seekerProfiles)
    .values({ userId: account.id, ...preferences })
    .onConflictDoUpdate({ target: seekerProfiles.userId, set: preferences });
  revalidateUser(account.clerkId);
  // Joining or leaving the talent pool changes who the search index holds.
  if (preferences.discoverable !== (account.seekerProfile?.discoverable ?? true))
    await syncSeekerIndex(account.id);

  revalidatePath("/seeker/settings");
  revalidatePath("/seeker/profile");
  revalidatePath("/seeker/invites");
  return { saved: true };
}

export type CoverState = { message: string } | null;

async function currentSeeker() {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  return account?.role === "seeker" ? account : null;
}

// Stores the cover image the picker resized, replacing any earlier one.
export async function saveCover(formData: FormData): Promise<CoverState> {
  const account = await currentSeeker();
  if (!account) return { message: "Sign in as a job seeker." };

  const file = formData.get("cover");
  if (!(file instanceof File)) return { message: "Pick an image first." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = checkCover(file.type, bytes);
  if (problem) return { message: problem };

  const cover = {
    mime: file.type,
    data: Buffer.from(bytes).toString("base64"),
    updatedAt: new Date(),
  };
  const db = getDb();
  await db.batch([
    db
      .insert(profileCovers)
      .values({ userId: account.id, ...cover })
      .onConflictDoUpdate({ target: profileCovers.userId, set: cover }),
    db
      .insert(seekerProfiles)
      .values({ userId: account.id, coverUpdatedAt: cover.updatedAt })
      .onConflictDoUpdate({
        target: seekerProfiles.userId,
        set: { coverUpdatedAt: cover.updatedAt },
      }),
  ]);
  revalidateUser(account.clerkId);
  revalidatePath("/seeker/profile");
  return null;
}

export async function removeCover(): Promise<CoverState> {
  const account = await currentSeeker();
  if (!account) return { message: "Sign in as a job seeker." };

  const db = getDb();
  await db.batch([
    db.delete(profileCovers).where(eq(profileCovers.userId, account.id)),
    db
      .update(seekerProfiles)
      .set({ coverUpdatedAt: null })
      .where(eq(seekerProfiles.userId, account.id)),
  ]);
  revalidateUser(account.clerkId);
  revalidatePath("/seeker/profile");
  return null;
}

export async function saveRecruiterSettings(
  _previous: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const { isAuthenticated } = await auth();
  const account = isAuthenticated ? await getCurrentUser() : null;
  if (!account || account.role !== "recruiter" || !account.company)
    return { message: "Sign in as a recruiter." };

  const parsed = recruiterSettingsSchema.safeParse({
    name: text(formData, "name"),
    companyName: text(formData, "companyName"),
    companySize: text(formData, "companySize"),
    industry: text(formData, "industry"),
  });
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const data = parsed.data;
  const db = getDb();
  await db.batch([
    db.update(users).set({ name: data.name }).where(eq(users.id, account.id)),
    db
      .update(companies)
      .set({ name: data.companyName, size: data.companySize, industry: data.industry })
      .where(eq(companies.id, account.company.id)),
  ]);
  revalidateUser(account.clerkId);
  if (data.name !== account.name) await syncClerkName(account.clerkId, data.name);

  revalidatePath("/recruiter/dashboard");
  revalidatePath("/recruiter/settings");
  revalidatePath("/jobs");
  return { saved: true };
}
