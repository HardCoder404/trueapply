import type { Company, SeekerProfile } from "./types";

export type Completion = {
  percent: number;
  missing: string[];
};

// The parts of a seeker profile the completion check reads, as Drizzle column
// picks, so a query that only needs the check can ask for just these.
export const completionColumns = {
  headline: true,
  currentPosition: true,
  bio: true,
  skills: true,
  location: true,
  experienceLevel: true,
  noticePeriod: true,
  workMode: true,
  preferredRoles: true,
  phone: true,
  phoneVerifiedAt: true,
} as const;

export type CompletionProfile = Pick<SeekerProfile, keyof typeof completionColumns>;

// What a company sees of an applicant beyond the public profile: the check
// above plus the private contact and resume fields.
export const applicantColumns = {
  ...completionColumns,
  resumeUrl: true,
  currentCtc: true,
  expectedCtc: true,
  whatsapp: true,
  shareEmail: true,
} as const;

function summarise(checks: Array<[label: string, done: boolean]>): Completion {
  const missing = checks.filter(([, done]) => !done).map(([label]) => label);
  return {
    percent: Math.round(((checks.length - missing.length) / checks.length) * 100),
    missing,
  };
}

// Links, the resume and expected pay are left out on purpose: not everyone
// has a site or a hosted resume, and pay is theirs to keep to themselves.
export function seekerCompletion(profile: CompletionProfile | null): Completion {
  return summarise([
    ["Headline", Boolean(profile?.headline)],
    ["Current position", Boolean(profile?.currentPosition)],
    ["Location", Boolean(profile?.location)],
    ["Skills", (profile?.skills.length ?? 0) > 0],
    ["Preferred roles", (profile?.preferredRoles.length ?? 0) > 0],
    ["Experience level", Boolean(profile?.experienceLevel)],
    ["Notice period", Boolean(profile?.noticePeriod)],
    ["Work preference", Boolean(profile?.workMode)],
    ["Bio", Boolean(profile?.bio)],
    // A number counts once a code texted to it came back.
    ["Verified phone number", Boolean(profile?.phone && profile.phoneVerifiedAt)],
  ]);
}

export function recruiterCompletion(company: Company | null): Completion {
  return summarise([
    ["Company name", Boolean(company?.name)],
    ["Company domain", Boolean(company?.domain)],
    ["Company size", Boolean(company?.size)],
    ["Industry", Boolean(company?.industry)],
    ["Verified work email", Boolean(company?.verified)],
  ]);
}
