export const siteConfig = {
  name: "TrueApply",
  tagline: "True jobs. True skills. True hiring.",
  description:
    "TrueApply is the trust layer between job seekers and recruiters. Candidates prove skills through real challenges, companies prove their roles are real, and AI keeps both sides honest.",
  locale: "en_IN",
} as const;

// Where the site is served. NEXT_PUBLIC_SITE_URL pins it; on Vercel it falls
// back to the project's production address, whatever Vercel named it.
const vercelHost =
  process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ||
  process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");

export const userRoles = ["seeker", "recruiter"] as const;
export type UserRole = (typeof userRoles)[number];

export const jobStatuses = ["draft", "open", "closed", "archived"] as const;
export type JobStatus = (typeof jobStatuses)[number];

export const applicationStages = [
  "applied",
  "reviewed",
  "shortlisted",
  "interview",
  "offered",
  "hired",
  "rejected",
] as const;
export type ApplicationStage = (typeof applicationStages)[number];

// What a notification in the header bell is about. The first six reach job
// seekers, the rest reach everyone on a company's hiring team.
export const notificationKinds = [
  "stage",
  "live_round",
  "invite",
  "score",
  "role_closed",
  "applicant",
  "invite_reply",
  "live_done",
  "teammate",
  "waiting",
  "role_expired",
] as const;
export type NotificationKind = (typeof notificationKinds)[number];

export const challengeTypes = [
  "frontend",
  "backend",
  "data",
  "design",
  "general",
] as const;
export type ChallengeType = (typeof challengeTypes)[number];

export const challengeDifficulties = ["easy", "medium", "hard"] as const;
export type ChallengeDifficulty = (typeof challengeDifficulties)[number];

// "solo" tasks are the candidate's own work. On the "ai_allowed" track any
// tool goes, and the grade is about reviewing what an assistant wrote.
export const challengeModes = ["solo", "ai_allowed"] as const;
export type ChallengeMode = (typeof challengeModes)[number];

// A live round is one short task a company asks a finalist to take in one
// sitting.
export const liveRoundMinutes = 15;
export const liveRoundStages = ["shortlisted", "interview"] as const;

export const companySizes = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;
export type CompanySize = (typeof companySizes)[number];

// What kind of employer this is. A staffing agency hires for its clients,
// which a candidate deserves to know before applying.
export const companyKinds = ["product", "services", "agency", "nonprofit"] as const;
export type CompanyKind = (typeof companyKinds)[number];

export const companyKindLabels: Record<CompanyKind, string> = {
  product: "Product company",
  services: "IT services or consulting",
  agency: "Staffing or recruitment agency",
  nonprofit: "Non-profit or government",
};

// The same, short enough to sit four in a row.
export const companyKindShortLabels: Record<CompanyKind, string> = {
  product: "Product",
  services: "IT services",
  agency: "Staffing agency",
  nonprofit: "Non-profit or govt",
};

export const fundingStages = [
  "bootstrapped",
  "seed",
  "series_a",
  "series_b",
  "series_c_plus",
  "public",
] as const;
export type FundingStage = (typeof fundingStages)[number];

export const fundingStageLabels: Record<FundingStage, string> = {
  bootstrapped: "Bootstrapped",
  seed: "Seed",
  series_a: "Series A",
  series_b: "Series B",
  series_c_plus: "Series C or later",
  public: "Listed",
};

// The perks a company can tick on its profile. Anything else is typed in.
export const commonBenefits = [
  "Health insurance",
  "Flexible hours",
  "Remote friendly",
  "Learning budget",
  "ESOPs",
  "Paid parental leave",
  "Wellness allowance",
  "Meals at office",
] as const;

// What a role is, as every job board asks it.
export const employmentTypes = [
  "full_time",
  "part_time",
  "internship",
  "contract",
  "freelance",
] as const;
export type EmploymentType = (typeof employmentTypes)[number];

export const employmentTypeLabels: Record<EmploymentType, string> = {
  full_time: "Full-time",
  part_time: "Part-time",
  internship: "Internship",
  contract: "Contract",
  freelance: "Freelance",
};

export const workplaceTypes = ["on_site", "hybrid", "remote"] as const;
export type WorkplaceType = (typeof workplaceTypes)[number];

export const workplaceLabels: Record<WorkplaceType, string> = {
  on_site: "On-site",
  hybrid: "Hybrid",
  remote: "Remote",
};

export const experienceLevels = ["intern", "junior", "mid", "senior", "lead"] as const;
export type ExperienceLevel = (typeof experienceLevels)[number];

export const experienceLevelLabels: Record<ExperienceLevel, string> = {
  intern: "Student or intern",
  junior: "0–2 years",
  mid: "2–5 years",
  senior: "5–10 years",
  lead: "10+ years",
};

// How soon a seeker can start. Hiring in India runs on notice periods.
export const noticePeriods = [
  "immediate",
  "15-days",
  "30-days",
  "60-days",
  "90-days",
] as const;
export type NoticePeriod = (typeof noticePeriods)[number];

export const noticePeriodLabels: Record<NoticePeriod, string> = {
  immediate: "Right away",
  "15-days": "15 days",
  "30-days": "30 days",
  "60-days": "60 days",
  "90-days": "90 days",
};

export function noticeSummary(period: NoticePeriod) {
  return period === "immediate"
    ? "Can start right away"
    : `${noticePeriodLabels[period]} notice`;
}

export const workModes = ["remote", "hybrid", "onsite", "any"] as const;
export type WorkMode = (typeof workModes)[number];

export const workModeLabels: Record<WorkMode, string> = {
  remote: "Remote",
  hybrid: "Hybrid",
  onsite: "In the office",
  any: "No preference",
};

export const industries = [
  "Software",
  "Fintech",
  "E-commerce",
  "Healthcare",
  "Education",
  "Media",
  "Consulting",
  "Other",
] as const;

export const freeMailDomains = new Set([
  "gmail.com",
  "googlemail.com",
  "yahoo.com",
  "yahoo.in",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "icloud.com",
  "me.com",
  "proton.me",
  "protonmail.com",
  "rediffmail.com",
  "aol.com",
  "yandex.com",
  "zoho.com",
]);

export const realityThresholds = {
  verified: 80,
  likelyReal: 55,
} as const;

export const recruiterResponseWindowDays = 7;
