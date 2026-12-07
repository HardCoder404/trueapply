import { relations } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

import {
  applicationStages,
  challengeDifficulties,
  challengeModes,
  challengeTypes,
  companyKinds,
  companySizes,
  employmentTypes,
  experienceLevels,
  fundingStages,
  jobStatuses,
  noticePeriods,
  notificationKinds,
  userRoles,
  workModes,
  workplaceTypes,
} from "@/lib/constants";

export { employmentTypes, workplaceTypes };

// A page a person adds to their profile beyond the fixed links.
export type ProfileLink = { label: string; url: string };

// The background a seeker writes about themselves, LinkedIn style. None of it
// is checked by the platform, so every page shows it as self-reported. Months
// are "2024-06"; an end of null means it is still going.

export type ExperienceEntry = {
  id: string;
  title: string;
  company: string;
  // The company's website, when it was picked from the search, for its logo.
  domain?: string | null;
  type: (typeof employmentTypes)[number];
  location: string | null;
  workplace: (typeof workplaceTypes)[number] | null;
  start: string;
  end: string | null;
  description: string | null;
  skills: string[];
};

export type EducationEntry = {
  id: string;
  school: string;
  domain?: string | null;
  degree: string;
  field: string | null;
  start: string | null;
  end: string | null;
  grade: string | null;
  description: string | null;
};

export type ProjectEntry = {
  id: string;
  name: string;
  start: string | null;
  end: string | null;
  description: string | null;
  url: string | null;
  repoUrl: string | null;
  skills: string[];
  // When its screenshot was uploaded, for the image's address. Null: none.
  shotAt: number | null;
};

export const userRoleEnum = pgEnum("user_role", userRoles);
export const companySizeEnum = pgEnum("company_size", companySizes);
export const jobStatusEnum = pgEnum("job_status", jobStatuses);
export const challengeTypeEnum = pgEnum("challenge_type", challengeTypes);
export const challengeDifficultyEnum = pgEnum(
  "challenge_difficulty",
  challengeDifficulties,
);
export const challengeModeEnum = pgEnum("challenge_mode", challengeModes);
export const experienceLevelEnum = pgEnum("experience_level", experienceLevels);
export const noticePeriodEnum = pgEnum("notice_period", noticePeriods);
export const workModeEnum = pgEnum("work_mode", workModes);
export const companyKindEnum = pgEnum("company_kind", companyKinds);
export const fundingStageEnum = pgEnum("funding_stage", fundingStages);
export const employmentTypeEnum = pgEnum("employment_type", employmentTypes);
export const workplaceEnum = pgEnum("workplace", workplaceTypes);
export const submissionStatusEnum = pgEnum("submission_status", [
  "started",
  "submitted",
  "defending",
  "evaluated",
  "failed",
]);
export const applicationStageEnum = pgEnum("application_stage", applicationStages);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    clerkId: text("clerk_id").notNull(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    handle: text("handle"),
    role: userRoleEnum("role").notNull(),
    // Copied from Clerk (primary email confirmed) so pages that never call
    // Clerk can still decide whether to show the verified tick.
    emailVerified: boolean("email_verified").default(false).notNull(),
    // The company a recruiter hires for. Its creator owns it; colleagues on
    // the same email domain join it and share its roles and applicants.
    companyId: uuid("company_id").references((): AnyPgColumn => companies.id, {
      onDelete: "set null",
    }),
    // What the recruiter does there: "Talent partner", "Founder".
    jobTitle: text("job_title"),
    ...timestamps,
  },
  (table) => [
    index("users_company_id_idx").on(table.companyId),
    uniqueIndex("users_clerk_id_idx").on(table.clerkId),
    uniqueIndex("users_email_idx").on(table.email),
    uniqueIndex("users_handle_idx").on(table.handle),
  ],
);

export const seekerProfiles = pgTable(
  "seeker_profiles",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    headline: text("headline"),
    bio: text("bio"),
    skills: text("skills").array().default([]).notNull(),
    location: text("location"),
    experienceLevel: experienceLevelEnum("experience_level"),
    preferredRoles: text("preferred_roles").array().default([]).notNull(),
    discoverable: boolean("discoverable").default(true).notNull(),
    resumeUrl: text("resume_url"),
    // Which emails the seeker still wants: news on their applications, and
    // invitations from companies that found them in the talent pool.
    emailUpdates: boolean("email_updates").default(true).notNull(),
    emailInvites: boolean("email_invites").default(true).notNull(),
    // Set when the seeker uploads a cover image. The image itself lives in
    // profile_covers, so loading a profile never drags it along.
    coverUpdatedAt: timestamp("cover_updated_at", { withTimezone: true }),
    // Where they are right now: "Frontend engineer at Razorpay", "Final year,
    // IIT Delhi". Public, like the headline.
    currentPosition: text("current_position"),
    noticePeriod: noticePeriodEnum("notice_period"),
    workMode: workModeEnum("work_mode"),
    websiteUrl: text("website_url"),
    githubUrl: text("github_url"),
    linkedinUrl: text("linkedin_url"),
    xUrl: text("x_url"),
    // Any further pages the person adds themselves, in their order.
    links: jsonb("links").$type<ProfileLink[]>().default([]).notNull(),
    // Contact details. Only the seeker sees them on their profile; a company
    // sees them beside the resume link once the person applied to its role or
    // took its challenge. Pay is in lakhs of rupees a year.
    phone: text("phone"),
    // Whether companies that may see the phone number can also message it on
    // WhatsApp, and whether they may see the sign-in email as well.
    whatsapp: boolean("whatsapp").default(false).notNull(),
    shareEmail: boolean("share_email").default(false).notNull(),
    // Cost to company a year, in rupees: what they earn now and want next.
    currentCtc: integer("current_ctc"),
    expectedCtc: integer("expected_ctc"),
    experience: jsonb("experience").$type<ExperienceEntry[]>().default([]).notNull(),
    education: jsonb("education").$type<EducationEntry[]>().default([]).notNull(),
    projects: jsonb("projects").$type<ProjectEntry[]>().default([]).notNull(),
    ...timestamps,
  },
  (table) => [uniqueIndex("seeker_profiles_user_id_idx").on(table.userId)],
);

// One cover image per seeker, resized in the browser before it is sent and
// kept as base64 text: small enough for a row, and no file storage to run.
export const profileCovers = pgTable("profile_covers", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  mime: text("mime").notNull(),
  data: text("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

// A project's screenshot, kept like the cover: resized in the browser, stored
// as base64, served from its own address.
export const projectShots = pgTable(
  "project_shots",
  {
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    projectId: uuid("project_id").notNull(),
    mime: text("mime").notNull(),
    data: text("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.projectId] })],
);

export const companies = pgTable(
  "companies",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    domain: text("domain"),
    size: companySizeEnum("size"),
    industry: text("industry"),
    about: text("about"),
    website: text("website"),
    headquarters: text("headquarters"),
    foundedYear: integer("founded_year"),
    verified: boolean("verified").default(false).notNull(),
    // The address of its public page, /companies/<slug>.
    slug: text("slug"),
    tagline: text("tagline"),
    kind: companyKindEnum("kind"),
    fundingStage: fundingStageEnum("funding_stage"),
    linkedinUrl: text("linkedin_url"),
    xUrl: text("x_url"),
    // Other cities it has offices in, besides the headquarters.
    offices: text("offices").array().default([]).notNull(),
    benefits: text("benefits").array().default([]).notNull(),
    techStack: text("tech_stack").array().default([]).notNull(),
    values: jsonb("values").$type<CompanyNote[]>().default([]).notNull(),
    // The rounds a candidate goes through, in order.
    hiringProcess: jsonb("hiring_process").$type<CompanyNote[]>().default([]).notNull(),
    // When the logo or cover was uploaded; the image itself is in
    // company_images. Null: none, the logo falls back to the domain's.
    logoUpdatedAt: timestamp("logo_updated_at", { withTimezone: true }),
    coverUpdatedAt: timestamp("cover_updated_at", { withTimezone: true }),
    // The recruiter who created it.
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    ...timestamps,
  },
  (table) => [
    index("companies_user_id_idx").on(table.userId),
    uniqueIndex("companies_domain_idx").on(table.domain),
    uniqueIndex("companies_slug_idx").on(table.slug),
  ],
);

// A value the company lives by, or one round of its hiring process.
export type CompanyNote = { title: string; detail: string | null };

// A company's logo and cover, kept like a seeker's cover.
export const companyImages = pgTable(
  "company_images",
  {
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    kind: text("kind", { enum: ["logo", "cover"] }).notNull(),
    mime: text("mime").notNull(),
    data: text("data").notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.companyId, table.kind] })],
);

export type RealitySignal = {
  key: string;
  label: string;
  points: number;
  max: number;
  detail: string;
};

export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    salaryMin: integer("salary_min").notNull(),
    salaryMax: integer("salary_max").notNull(),
    location: text("location").notNull(),
    // True when the workplace is remote; kept for the board's remote filter.
    remote: boolean("remote").default(false).notNull(),
    workplace: workplaceEnum("workplace").default("on_site").notNull(),
    employmentType: employmentTypeEnum("employment_type").default("full_time").notNull(),
    // Years of experience asked for. Null max: no upper bound.
    experienceMin: smallint("experience_min").default(0).notNull(),
    experienceMax: smallint("experience_max"),
    openings: smallint("openings").default(1).notNull(),
    department: text("department"),
    skills: text("skills").array().default([]).notNull(),
    deadline: timestamp("deadline", { withTimezone: true }).notNull(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    realityScore: smallint("reality_score"),
    realityBreakdown: jsonb("reality_breakdown").$type<RealitySignal[]>(),
    status: jobStatusEnum("status").default("draft").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("jobs_slug_idx").on(table.slug),
    index("jobs_company_id_idx").on(table.companyId),
    index("jobs_status_deadline_idx").on(table.status, table.deadline),
    index("jobs_reality_score_idx").on(table.realityScore),
  ],
);

export const challenges = pgTable(
  "challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    skill: text("skill").notNull(),
    type: challengeTypeEnum("type").notNull(),
    difficulty: challengeDifficultyEnum("difficulty").notNull(),
    timeLimitMinutes: smallint("time_limit_minutes").notNull(),
    language: text("language"),
    starterCode: text("starter_code"),
    rubric: jsonb("rubric").$type<string[]>().default([]).notNull(),
    brief: jsonb("brief").$type<ChallengeBrief>(),
    position: smallint("position").default(0).notNull(),
    active: boolean("active").default(true).notNull(),
    custom: boolean("custom").default(false).notNull(),
    mode: challengeModeEnum("mode").default("solo").notNull(),
    // Notes only the grader and the company read, such as the defects planted
    // in an AI-written draft. Never sent to the candidate.
    answerKey: text("answer_key"),
    // Set on a live-round task: only this candidate can see and take it, and
    // it stays out of the role's public challenge list.
    liveForUserId: uuid("live_for_user_id").references(() => users.id, {
      onDelete: "cascade",
    }),
    ...timestamps,
  },
  (table) => [
    index("challenges_job_id_idx").on(table.jobId),
    index("challenges_live_for_user_idx").on(table.liveForUserId),
  ],
);

export type IntegritySignals = {
  pasteAttempts: number;
  tabSwitches: number;
  activeSeconds: number;
};

// A proctored attempt runs in full screen. Each time the candidate leaves it
// (another tab or window, out of full screen, or the Exit button) is one
// strike; the third ends the attempt and submits what is there.
export type ProctorLeave = "tab" | "window" | "fullscreen" | "exit";

export type Proctoring = {
  strikes: number;
  events: { kind: ProctorLeave; at: string }[];
  endedForLeaving: boolean;
};

export type EvaluationBreakdown = {
  correctness: number;
  quality: number;
  edgeCases: number;
  readability: number;
  strengths: string[];
  gaps: string[];
};

export type DefenseQuestion = {
  question: string;
  answer: string | null;
  score: number | null;
  note: string | null;
};

// The explain-your-code round that follows grading: questions about the
// candidate's own submission, their timed answers, and how well those answers
// match the code. Dates are ISO strings because the column is JSON.
export type Defense = {
  questions: DefenseQuestion[];
  askedAt: string;
  answeredAt: string | null;
  integrity: IntegritySignals | null;
  score: number | null;
  summary: string | null;
  // Set when time ran out and the last autosave was graded without the
  // candidate there: the questions wait until they come back for them.
  deferred?: "time_up";
};

// The full task as a candidate reads it, the way a coding platform lays a
// problem out. `description` keeps the one-paragraph summary for lists.
export type ChallengeBrief = {
  context: string;
  task: string;
  requirements: string[];
  examples: { input: string; output: string; explanation: string | null }[];
  constraints: string[];
  deliverable: string;
};

export const submissions = pgTable(
  "submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    challengeId: uuid("challenge_id")
      .references(() => challenges.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    status: submissionStatusEnum("status").default("started").notNull(),
    code: text("code"),
    runOutput: text("run_output"),
    // The verified score that ranks, feeds the portfolio and the talent pool:
    // the code score scaled by authorship. Null until the defence is settled.
    score: smallint("score"),
    // The rubric score of the code on its own.
    codeScore: smallint("code_score"),
    // 0-100: how confident the platform is that the candidate wrote and
    // understands the code, from the attempt signals, the snapshots and the
    // defence round.
    authorship: smallint("authorship"),
    feedback: text("feedback"),
    breakdown: jsonb("breakdown").$type<EvaluationBreakdown>(),
    integrity: jsonb("integrity").$type<IntegritySignals>(),
    proctoring: jsonb("proctoring").$type<Proctoring>(),
    defense: jsonb("defense").$type<Defense>(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: timestamps.createdAt,
  },
  (table) => [
    uniqueIndex("submissions_challenge_user_idx").on(table.challengeId, table.userId),
    index("submissions_user_id_idx").on(table.userId),
    index("submissions_user_status_idx").on(table.userId, table.status),
  ],
);

// Webcam stills from a proctored attempt. The page checks the camera every
// few seconds and keeps a frame when the picture changed (someone moved,
// left or joined) and once a minute otherwise. Kept as small JPEG data URLs.
export const proctorFrames = pgTable(
  "proctor_frames",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .references(() => submissions.id, { onDelete: "cascade" })
      .notNull(),
    takenAt: timestamp("taken_at", { withTimezone: true }).defaultNow().notNull(),
    // How much the picture changed since the last kept frame, 0-100.
    motion: smallint("motion").notNull(),
    image: text("image").notNull(),
  },
  (table) => [
    index("proctor_frames_submission_idx").on(table.submissionId, table.takenAt),
  ],
);

// The editor's contents every half minute during an attempt, so a recruiter
// can replay how the code came together and the platform can see whether it
// grew keystroke by keystroke or arrived in one block.
export const submissionSnapshots = pgTable(
  "submission_snapshots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    submissionId: uuid("submission_id")
      .references(() => submissions.id, { onDelete: "cascade" })
      .notNull(),
    takenAt: timestamp("taken_at", { withTimezone: true }).defaultNow().notNull(),
    chars: integer("chars").notNull(),
    code: text("code").notNull(),
  },
  (table) => [
    index("submission_snapshots_submission_idx").on(table.submissionId, table.takenAt),
  ],
);

export const skillScores = pgTable(
  "skill_scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    skill: text("skill").notNull(),
    score: smallint("score").notNull(),
    challengeId: uuid("challenge_id").references(() => challenges.id, {
      onDelete: "set null",
    }),
    // The track of the challenge that set this score.
    mode: challengeModeEnum("mode").default("solo").notNull(),
    verifiedAt: timestamp("verified_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("skill_scores_user_skill_idx").on(table.userId, table.skill)],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    status: applicationStageEnum("status").default("applied").notNull(),
    skillScore: smallint("skill_score"),
    note: text("note"),
    reason: text("reason"),
    appliedAt: timestamp("applied_at", { withTimezone: true }).defaultNow().notNull(),
    stageChangedAt: timestamp("stage_changed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    firstResponseAt: timestamp("first_response_at", { withTimezone: true }),
    nudgedAt: timestamp("nudged_at", { withTimezone: true }),
    // The live round the company asked this candidate to take, if any.
    liveChallengeId: uuid("live_challenge_id").references(() => challenges.id, {
      onDelete: "set null",
    }),
    liveRequestedAt: timestamp("live_requested_at", { withTimezone: true }),
    updatedAt: timestamps.updatedAt,
  },
  (table) => [
    uniqueIndex("applications_job_user_idx").on(table.jobId, table.userId),
    index("applications_user_id_idx").on(table.userId),
    index("applications_status_idx").on(table.status),
    index("applications_job_status_idx").on(table.jobId, table.status),
  ],
);

export const applicationEvents = pgTable(
  "application_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .references(() => applications.id, { onDelete: "cascade" })
      .notNull(),
    fromStage: applicationStageEnum("from_stage"),
    toStage: applicationStageEnum("to_stage").notNull(),
    reason: text("reason"),
    actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamps.createdAt,
  },
  (table) => [
    index("application_events_application_id_idx").on(table.applicationId),
    index("application_events_to_stage_idx").on(table.toStage, table.createdAt),
  ],
);

export const coachRoleEnum = pgEnum("coach_role", ["user", "assistant"]);

export const jobEmbeddings = pgTable(
  "job_embeddings",
  {
    jobId: uuid("job_id")
      .primaryKey()
      .references(() => jobs.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 384 }).notNull(),
    updatedAt: timestamps.updatedAt,
  },
  (table) => [
    index("job_embeddings_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  ],
);

export type CoachSource = { slug: string; title: string; company: string };

export const coachConversations = pgTable(
  "coach_conversations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    title: text("title").notNull(),
    ...timestamps,
  },
  (table) => [index("coach_conversations_user_id_idx").on(table.userId)],
);

export const coachMessages = pgTable(
  "coach_messages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    conversationId: uuid("conversation_id")
      .references(() => coachConversations.id, { onDelete: "cascade" })
      .notNull(),
    role: coachRoleEnum("role").notNull(),
    content: text("content").notNull(),
    sources: jsonb("sources").$type<CoachSource[]>(),
    toolsUsed: jsonb("tools_used").$type<string[]>(),
    createdAt: timestamps.createdAt,
  },
  (table) => [index("coach_messages_conversation_id_idx").on(table.conversationId)],
);

export const coachConversationsRelations = relations(
  coachConversations,
  ({ one, many }) => ({
    user: one(users, { fields: [coachConversations.userId], references: [users.id] }),
    messages: many(coachMessages),
  }),
);

export const coachMessagesRelations = relations(coachMessages, ({ one }) => ({
  conversation: one(coachConversations, {
    fields: [coachMessages.conversationId],
    references: [coachConversations.id],
  }),
}));

export const seekerEmbeddings = pgTable(
  "seeker_embeddings",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 384 }).notNull(),
    updatedAt: timestamps.updatedAt,
  },
  (table) => [
    index("seeker_embeddings_embedding_idx").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  ],
);

export const candidateMatches = pgTable(
  "candidate_matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    score: smallint("score").notNull(),
    skillMatch: smallint("skill_match").notNull(),
    performance: smallint("performance").notNull(),
    trajectory: smallint("trajectory").notNull(),
    reasoning: text("reasoning"),
    computedAt: timestamp("computed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("candidate_matches_job_user_idx").on(table.jobId, table.userId),
    index("candidate_matches_job_id_idx").on(table.jobId),
  ],
);

export const notificationKindEnum = pgEnum("notification_kind", notificationKinds);

// What the bell in the header lists. Each row is one person's copy, so a
// hiring team of three gets three rows and each reads its own.
export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    kind: notificationKindEnum("kind").notNull(),
    title: text("title").notNull(),
    body: text("body"),
    href: text("href").notNull(),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("notifications_user_created_idx").on(table.userId, table.createdAt)],
);

export type Notification = typeof notifications.$inferSelect;

export const inviteStatusEnum = pgEnum("invite_status", [
  "pending",
  "accepted",
  "declined",
]);

export const invites = pgTable(
  "invites",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobId: uuid("job_id")
      .references(() => jobs.id, { onDelete: "cascade" })
      .notNull(),
    userId: uuid("user_id")
      .references(() => users.id, { onDelete: "cascade" })
      .notNull(),
    companyId: uuid("company_id")
      .references(() => companies.id, { onDelete: "cascade" })
      .notNull(),
    message: text("message").notNull(),
    salaryMin: integer("salary_min").notNull(),
    salaryMax: integer("salary_max").notNull(),
    matchScore: smallint("match_score"),
    status: inviteStatusEnum("status").default("pending").notNull(),
    declineReason: text("decline_reason"),
    applicationId: uuid("application_id").references(() => applications.id, {
      onDelete: "set null",
    }),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("invites_job_user_idx").on(table.jobId, table.userId),
    index("invites_user_id_idx").on(table.userId),
    index("invites_company_id_idx").on(table.companyId),
    index("invites_status_idx").on(table.status),
  ],
);

export const invitesRelations = relations(invites, ({ one }) => ({
  job: one(jobs, { fields: [invites.jobId], references: [jobs.id] }),
  user: one(users, { fields: [invites.userId], references: [users.id] }),
  company: one(companies, { fields: [invites.companyId], references: [companies.id] }),
  application: one(applications, {
    fields: [invites.applicationId],
    references: [applications.id],
  }),
}));

export const candidateMatchesRelations = relations(candidateMatches, ({ one }) => ({
  job: one(jobs, { fields: [candidateMatches.jobId], references: [jobs.id] }),
  user: one(users, { fields: [candidateMatches.userId], references: [users.id] }),
}));

// One row per paid model call a person asks for (writing challenges, grading
// retries, ranking, coach messages), so each can be capped per day. Kept apart
// from the things it counts, so deleting a conversation does not reset it.
export const usageEvents = pgTable(
  "usage_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    action: text("action").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("usage_events_user_action_idx").on(table.userId, table.action, table.createdAt),
  ],
);

export const cronRuns = pgTable(
  "cron_runs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    ok: boolean("ok").notNull(),
    durationMs: integer("duration_ms").notNull(),
    result: jsonb("result"),
    ranAt: timestamp("ran_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("cron_runs_name_ran_at_idx").on(table.name, table.ranAt)],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  seekerProfile: one(seekerProfiles, {
    fields: [users.id],
    references: [seekerProfiles.userId],
  }),
  company: one(companies, {
    fields: [users.companyId],
    references: [companies.id],
    relationName: "members",
  }),
  submissions: many(submissions),
  skillScores: many(skillScores),
  applications: many(applications),
  invites: many(invites),
}));

export const seekerProfilesRelations = relations(seekerProfiles, ({ one }) => ({
  user: one(users, { fields: [seekerProfiles.userId], references: [users.id] }),
}));

export const companiesRelations = relations(companies, ({ one, many }) => ({
  owner: one(users, { fields: [companies.userId], references: [users.id] }),
  members: many(users, { relationName: "members" }),
  jobs: many(jobs),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  company: one(companies, {
    fields: [jobs.companyId],
    references: [companies.id],
  }),
  challenges: many(challenges),
  applications: many(applications),
}));

export const challengesRelations = relations(challenges, ({ one, many }) => ({
  job: one(jobs, { fields: [challenges.jobId], references: [jobs.id] }),
  submissions: many(submissions),
}));

export const submissionsRelations = relations(submissions, ({ one, many }) => ({
  challenge: one(challenges, {
    fields: [submissions.challengeId],
    references: [challenges.id],
  }),
  user: one(users, { fields: [submissions.userId], references: [users.id] }),
  snapshots: many(submissionSnapshots),
}));

export const submissionSnapshotsRelations = relations(submissionSnapshots, ({ one }) => ({
  submission: one(submissions, {
    fields: [submissionSnapshots.submissionId],
    references: [submissions.id],
  }),
}));

export const skillScoresRelations = relations(skillScores, ({ one }) => ({
  user: one(users, { fields: [skillScores.userId], references: [users.id] }),
  challenge: one(challenges, {
    fields: [skillScores.challengeId],
    references: [challenges.id],
  }),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  job: one(jobs, { fields: [applications.jobId], references: [jobs.id] }),
  user: one(users, { fields: [applications.userId], references: [users.id] }),
  liveChallenge: one(challenges, {
    fields: [applications.liveChallengeId],
    references: [challenges.id],
  }),
  events: many(applicationEvents),
}));

export const applicationEventsRelations = relations(applicationEvents, ({ one }) => ({
  application: one(applications, {
    fields: [applicationEvents.applicationId],
    references: [applications.id],
  }),
  actor: one(users, { fields: [applicationEvents.actorId], references: [users.id] }),
}));
