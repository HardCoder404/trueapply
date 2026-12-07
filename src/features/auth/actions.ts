"use server";

import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { getDb } from "@/db";
import { companies, seekerProfiles, users } from "@/db/schema";
import { bareDomain, confirmedEmail, mayJoinTeam } from "@/features/companies/team";
import { teammateNotice } from "@/features/notifications/messages";
import { notifyTeam } from "@/features/notifications/notify";
import { slugify } from "@/lib/format";

import { dashboardPath, revalidateUser } from "./queries";
import { onboardingSchema, recruiterJoinSchema } from "./schemas";

export type OnboardingState = {
  errors?: Record<string, string[] | undefined>;
  message?: string;
} | null;

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function completeOnboarding(
  _previous: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const { isAuthenticated, userId } = await auth();
  const clerkUser = isAuthenticated ? await currentUser() : null;
  if (!userId || !clerkUser) {
    return { message: "Your session expired. Sign in and try again." };
  }

  const email =
    clerkUser.primaryEmailAddress?.emailAddress ??
    clerkUser.emailAddresses[0]?.emailAddress;
  const emailConfirmed = Boolean(
    email && confirmedEmail(email, clerkUser.primaryEmailAddress?.verification?.status),
  );
  if (!email) {
    return {
      message: "Your account has no email address. Add one in your profile first.",
    };
  }

  const role = text(formData, "role");
  const db = getDb();
  // A company already here, by the domain given: a colleague joins its team
  // rather than making a second copy. Only a confirmed address on that domain
  // may, since the team sees every applicant, and only a verified company is
  // joined. An unverified company holding the domain hands it over to the
  // first confirmed person from that domain, who starts a verified company.
  const joinDomain = bareDomain(text(formData, "companyDomain"));
  const team =
    role === "recruiter" && joinDomain
      ? await db.query.companies.findFirst({
          where: eq(companies.domain, joinDomain),
          columns: { id: true, name: true, domain: true, verified: true },
        })
      : null;
  const ownsDomain = Boolean(team && mayJoinTeam(email, team.domain, emailConfirmed));
  const takeover = team && !team.verified && ownsDomain ? team.id : null;
  if (team && !takeover && !ownsDomain) {
    return {
      errors: {
        companyDomain: [
          `${team.name} is already on TrueApply. Sign up with your @${team.domain} email to join its team.`,
        ],
      },
    };
  }

  if (team && !takeover) {
    const joined = recruiterJoinSchema.safeParse({
      role,
      name: text(formData, "name"),
      jobTitle: text(formData, "jobTitle"),
      companyDomain: joinDomain,
    });
    if (!joined.success) return { errors: z.flattenError(joined.error).fieldErrors };
    const existing = await db.query.users.findFirst({
      where: eq(users.clerkId, userId),
      columns: { role: true },
    });
    if (existing) redirect(dashboardPath(existing.role));
    const id = crypto.randomUUID();
    await db.insert(users).values({
      id,
      clerkId: userId,
      email,
      name: joined.data.name,
      handle: `${slugify(joined.data.name)}-${id.slice(0, 6)}`,
      role: "recruiter",
      emailVerified: emailConfirmed,
      companyId: team.id,
      jobTitle: joined.data.jobTitle,
    });
    await notifyTeam(
      team.id,
      teammateNotice({ name: joined.data.name, jobTitle: joined.data.jobTitle }),
      id,
    );
    revalidateUser(userId);
    const client = await clerkClient();
    await client.users.updateUserMetadata(userId, {
      publicMetadata: { role: "recruiter" },
    });
    redirect(dashboardPath("recruiter"));
  }

  const parsed = onboardingSchema.safeParse(
    role === "recruiter"
      ? {
          role,
          name: text(formData, "name"),
          jobTitle: text(formData, "jobTitle"),
          companyName: text(formData, "companyName"),
          companyDomain: text(formData, "companyDomain"),
          headquarters: text(formData, "headquarters"),
          kind: text(formData, "kind"),
          companySize: text(formData, "companySize"),
          industry: text(formData, "industry"),
          linkedinUrl: text(formData, "linkedinUrl"),
          tagline: text(formData, "tagline"),
        }
      : {
          role,
          name: text(formData, "name"),
          headline: text(formData, "headline"),
          bio: text(formData, "bio"),
          skills: formData
            .getAll("skills")
            .filter((s): s is string => typeof s === "string"),
          location: text(formData, "location"),
          experienceLevel: text(formData, "experienceLevel"),
          currentPosition: text(formData, "currentPosition"),
          workMode: text(formData, "workMode"),
          noticePeriod: text(formData, "noticePeriod"),
        },
  );

  if (!parsed.success) {
    return { errors: z.flattenError(parsed.error).fieldErrors };
  }

  const existing = await db.query.users.findFirst({
    where: eq(users.clerkId, userId),
    columns: { role: true },
  });
  if (existing) redirect(dashboardPath(existing.role));

  const data = parsed.data;
  const id = crypto.randomUUID();
  const account = {
    id,
    clerkId: userId,
    email,
    name: data.name,
    handle: `${slugify(data.name)}-${id.slice(0, 6)}`,
    role: data.role,
    emailVerified: emailConfirmed,
  };

  if (data.role === "seeker") {
    await db.batch([
      db.insert(users).values(account),
      db.insert(seekerProfiles).values({
        userId: id,
        headline: data.headline,
        bio: data.bio,
        skills: data.skills,
        location: data.location,
        experienceLevel: data.experienceLevel,
        currentPosition: data.currentPosition,
        workMode: data.workMode,
        noticePeriod: data.noticePeriod,
      }),
    ]);
  } else {
    // Signed up on the company's own domain: the same test as joining a team.
    const verified = mayJoinTeam(email, data.companyDomain, emailConfirmed);
    const companyId = crypto.randomUUID();

    // The company points at its creator and the creator back at the company,
    // so the recruiter goes in first and is linked once the company exists.
    await db.batch([
      // Frees the domain from an unverified company that held it; with no
      // takeover the id matches nothing.
      db
        .update(companies)
        .set({ domain: null })
        .where(eq(companies.id, takeover ?? companyId)),
      db.insert(users).values(account),
      db.insert(companies).values({
        id: companyId,
        userId: id,
        slug: `${slugify(data.companyName)}-${companyId.slice(0, 6)}`,
        name: data.companyName,
        domain: data.companyDomain,
        headquarters: data.headquarters,
        kind: data.kind,
        size: data.companySize,
        industry: data.industry,
        linkedinUrl: data.linkedinUrl,
        tagline: data.tagline,
        website: `https://${data.companyDomain}`,
        verified,
      }),
      db
        .update(users)
        .set({ companyId, jobTitle: data.jobTitle })
        .where(eq(users.id, id)),
    ]);
  }

  revalidateUser(userId);
  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, { publicMetadata: { role: data.role } });

  redirect(dashboardPath(data.role));
}
