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
  education: true,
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
// Education counts; work experience and projects do not, so a fresher with
// neither can still reach 100%.
export function seekerCompletion(profile: CompletionProfile | null): Completion {
  return summarise([
    ["Professional headline", Boolean(profile?.headline)],
    ["Current role", Boolean(profile?.currentPosition)],
    ["Current city", Boolean(profile?.location)],
    ["Skills", (profile?.skills.length ?? 0) > 0],
    ["Preferred roles", (profile?.preferredRoles.length ?? 0) > 0],
    ["Experience level", Boolean(profile?.experienceLevel)],
    ["Notice period", Boolean(profile?.noticePeriod)],
    ["Work preference", Boolean(profile?.workMode)],
    ["Bio", Boolean(profile?.bio)],
    ["Education", (profile?.education.length ?? 0) > 0],
    ["Phone number", Boolean(profile?.phone)],
  ]);
}

// What a candidate looks for on a company page before applying. Funding,
// values, offices and the social links are extras that do not count.
export function recruiterCompletion(company: Company | null): Completion {
  return summarise([
    ["Logo", Boolean(company?.logoUpdatedAt || company?.domain)],
    ["Tagline", Boolean(company?.tagline)],
    ["About the company", Boolean(company?.about)],
    ["Headquarters", Boolean(company?.headquarters)],
    ["Company type", Boolean(company?.kind)],
    ["Company size", Boolean(company?.size)],
    ["Industry", Boolean(company?.industry)],
    ["Website", Boolean(company?.website)],
    ["Hiring process", (company?.hiringProcess.length ?? 0) > 0],
    ["Benefits", (company?.benefits.length ?? 0) > 0],
    ["Verified work email", Boolean(company?.verified)],
  ]);
}
