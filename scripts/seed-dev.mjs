// Fills an empty database with a realistic local dataset built around the
// two Clerk test accounts (see the comment at the bottom of .env):
//
//   node --env-file=.env scripts/seed-dev.mjs          # refuses to touch a non-empty database
//   node --env-file=.env scripts/seed-dev.mjs --reset  # wipes every table first
//
// Any other Clerk user that already finished onboarding (publicMetadata.role)
// gets a bare profile too, so existing sign-ins keep working after a reset.
// Run the reindex cron afterwards to build the vectors:
//   curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/reindex-jobs

import { randomUUID } from "node:crypto";

import { createClerkClient } from "@clerk/backend";
import { neon } from "@neondatabase/serverless";

const SEEKER_EMAIL = "seeker+clerk_test@example.com";
const RECRUITER_EMAIL = "hr+clerk_test@northwindlabs.com";

const sql = neon(process.env.DATABASE_URL);
const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });
const reset = process.argv.includes("--reset");

const slugify = (text) =>
  text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .slice(0, 60)
    .replace(/-$/, "");
const daysAgo = (days) => new Date(Date.now() - days * 864e5);
const daysAhead = (days) => new Date(Date.now() + days * 864e5);
const lakhs = (n) => n * 100_000;

const [{ count }] = await sql`select count(*)::int as count from users`;
if (count > 0 && !reset) {
  console.error(`users has ${count} rows; pass --reset to wipe the database first`);
  process.exit(1);
}
if (reset) {
  await sql`delete from users`;
  await sql`delete from cron_runs`;
  console.log("wiped");
}

const { data: clerkUsers } = await clerk.users.getUserList({ limit: 100 });
const byEmail = new Map(
  clerkUsers.map((u) => [u.emailAddresses[0]?.emailAddress?.toLowerCase(), u]),
);
const seekerClerk = byEmail.get(SEEKER_EMAIL);
const recruiterClerk = byEmail.get(RECRUITER_EMAIL);
if (!seekerClerk || !recruiterClerk) {
  console.error("create the test accounts first with scripts/create-test-user.mjs");
  process.exit(1);
}

async function insertUser(clerkUser, role, name) {
  const id = randomUUID();
  const email = clerkUser.emailAddresses[0].emailAddress;
  const emailVerified =
    clerkUser.primaryEmailAddress?.verification?.status === "verified";
  await sql`insert into users (id, clerk_id, email, name, handle, role, email_verified)
    values (${id}, ${clerkUser.id}, ${email}, ${name}, ${`${slugify(name)}-${id.slice(0, 6)}`}, ${role}, ${emailVerified})`;
  return id;
}

// --- people -----------------------------------------------------------------
const seekerId = await insertUser(seekerClerk, "seeker", "Test Seeker");
// Every part of the completion check is filled in, so the seeker can carry
// the verified tick once a challenge is graded. The phone number is a dummy.
await sql`insert into seeker_profiles (user_id, headline, current_position, bio, skills, location, experience_level, notice_period, work_mode, preferred_roles, phone, discoverable)
  values (${seekerId}, ${"Frontend engineer who ships"}, ${"Frontend engineer at a fintech startup"},
    ${"Four years building React products for fintech and marketplaces. I care about accessible UI, fast pages and tests that catch real bugs."},
    ${["React", "TypeScript", "Postgres", "Playwright", "Node.js"]}, ${"Bengaluru"}, ${"mid"}, ${"30-days"}, ${"hybrid"}, ${["Frontend Engineer", "Full-stack Engineer"]}, ${"+91 90000 00000"}, true)`;

// The demo company is made up; the details just fill its role pages.
const companyAbout =
  "Northwind Labs builds billing and payouts infrastructure for Indian SaaS companies. One API handles subscriptions, invoices with GST, and settlements over UPI and cards, so product teams ship pricing changes without touching money code.";

const recruiterId = await insertUser(recruiterClerk, "recruiter", "Test Recruiter");
const companyId = randomUUID();
await sql`insert into companies (id, slug, name, tagline, kind, funding_stage, domain, size, industry, about, website, headquarters, offices, founded_year, benefits, tech_stack, values, hiring_process, verified, user_id)
  values (${companyId}, ${`northwind-labs-${companyId.slice(0, 6)}`}, ${"Northwind Labs"}, ${"Billing and payouts for Indian SaaS"}, ${"product"}, ${"series_a"},
    ${"northwindlabs.com"}, ${"11-50"}, ${"Software"},
    ${companyAbout}, ${"https://northwindlabs.com"}, ${"Bengaluru, India"}, ${["Pune"]}, ${2019},
    ${["Health insurance", "Flexible hours", "Learning budget", "ESOPs"]}, ${["TypeScript", "React", "Go", "Postgres", "Kafka"]},
    ${JSON.stringify([{ title: "Write it down", detail: "Decisions live in docs, not in someone's head." }, { title: "Own the outcome", detail: "Whoever ships it watches it in production." }])}::jsonb,
    ${JSON.stringify([{ title: "Challenge on TrueApply", detail: "The skills on the role, graded the moment you submit." }, { title: "Technical interview", detail: "60 minutes with two engineers, on the code you wrote." }, { title: "Team chat", detail: "Meet the people you would work with." }, { title: "Offer", detail: "Within three working days of the last round." }])}::jsonb,
    true, ${recruiterId})`;
await sql`update users set company_id = ${companyId}, job_title = ${"Talent partner"} where id = ${recruiterId}`;

// Other accounts that already onboarded keep a minimal profile.
for (const u of clerkUsers) {
  if (u.id === seekerClerk.id || u.id === recruiterClerk.id) continue;
  const role = u.publicMetadata?.role;
  if (role !== "seeker" && role !== "recruiter") continue;
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ") || "Member";
  const id = await insertUser(u, role, name);
  if (role === "seeker") {
    await sql`insert into seeker_profiles (user_id, headline, skills, location, experience_level)
      values (${id}, ${"Software engineer"}, ${["TypeScript", "React", "Node.js"]}, ${"Bengaluru"}, ${"mid"})`;
    await sql`insert into skill_scores (user_id, skill, score) values (${id}, ${"TypeScript"}, 81)`;
  } else {
    const ownCompany = randomUUID();
    const companyName = `${name.split(" ")[0]} Co`;
    await sql`insert into companies (id, slug, name, domain, size, industry, verified, user_id)
      values (${ownCompany}, ${`${slugify(companyName)}-${ownCompany.slice(0, 6)}`}, ${companyName}, null, ${"1-10"}, ${"Software"}, false, ${id})`;
    await sql`update users set company_id = ${ownCompany} where id = ${id}`;
  }
  console.log(`kept ${role} ${name}`);
}

// --- roles ------------------------------------------------------------------
// Same six signals and weights as src/features/jobs/reality-score.ts.
const signals = (description, descriptionDetail, deadlineDays) => [
  {
    key: "description",
    label: "Description is specific",
    points: description,
    max: 20,
    detail: descriptionDetail,
  },
  {
    key: "salary",
    label: "Salary range disclosed",
    points: 20,
    max: 20,
    detail: "A tight, published range.",
  },
  {
    key: "deadline",
    label: "Realistic deadline",
    points: 10,
    max: 10,
    detail: `Closes in ${deadlineDays} days.`,
  },
  {
    key: "domain",
    label: "Verified company domain",
    points: 15,
    max: 15,
    detail: "The recruiter signed up with a company email.",
  },
  {
    key: "response-rate",
    label: "Company responds to applicants",
    points: 10,
    max: 20,
    detail: "No applicant history on TrueApply yet, so this starts at half credit.",
  },
  {
    key: "hires",
    label: "Has hired through TrueApply",
    points: 0,
    max: 15,
    detail: "No completed hires on the platform yet.",
  },
];

async function insertJob(job) {
  const id = randomUUID();
  await sql`insert into jobs (id, slug, title, description, salary_min, salary_max, location, remote, skills, deadline, company_id, reality_score, reality_breakdown, status, published_at)
    values (${id}, ${`${slugify(job.title)}-${id.slice(0, 6)}`}, ${job.title}, ${job.description}, ${job.salaryMin}, ${job.salaryMax}, ${job.location}, ${job.remote}, ${job.skills}, ${daysAhead(job.deadlineDays)}, ${companyId}, ${job.realityScore}, ${JSON.stringify(job.breakdown)}::jsonb, ${"open"}, ${daysAgo(job.publishedDaysAgo)})`;
  return id;
}

const frontendJob = await insertJob({
  title: "Senior Frontend Engineer",
  description:
    "We are a 14-person team building invoicing software for Indian SMEs. You will own the web app: a React 19 + TypeScript codebase with a design system, Playwright coverage and a weekly release train.\n\nFirst three months: ship the new invoice editor, cut the dashboard's LCP under 2 s on mid-range Android phones, and pair with two mid-level engineers on reviews.\n\nYou will work directly with the founders and the two backend engineers. We pay on time, answer every applicant, and publish the salary band because we expect you to negotiate from it.",
  salaryMin: lakhs(28),
  salaryMax: lakhs(36),
  location: "Bengaluru",
  remote: true,
  skills: ["React", "TypeScript", "Playwright", "CSS", "Performance"],
  deadlineDays: 24,
  publishedDaysAgo: 6,
  realityScore: 73,
  breakdown: signals(
    18,
    "Names the team size, the stack, the first three months and how reviews work.",
    24,
  ),
});
const backendJob = await insertJob({
  title: "Backend Engineer, Payments",
  description:
    "Own the payments service: Node.js, Postgres and a Stripe/Razorpay integration that moves about ₹40 crore a month. You will design idempotent APIs, reconcile settlements and keep the ledger correct under retries.\n\nExpect to write migrations, read query plans and own on-call for your service one week in four. We review every PR within a day.",
  salaryMin: lakhs(26),
  salaryMax: lakhs(38),
  location: "Bengaluru",
  remote: false,
  skills: ["Node.js", "Postgres", "TypeScript", "Playwright", "System design"],
  deadlineDays: 31,
  publishedDaysAgo: 4,
  realityScore: 74,
  breakdown: signals(
    19,
    "Names the service, the volume it handles, the on-call rota and the review turnaround.",
    31,
  ),
});
const dataJob = await insertJob({
  title: "Data Engineer",
  description:
    "Build the pipelines behind our reporting: Python, SQL and Airflow on top of Postgres and a small warehouse. First project is replacing nightly CSV exports with incremental models that finance can trust.",
  salaryMin: lakhs(18),
  salaryMax: lakhs(30),
  location: "Remote (India)",
  remote: true,
  skills: ["Python", "SQL", "Airflow", "Postgres"],
  deadlineDays: 40,
  publishedDaysAgo: 2,
  realityScore: 61,
  breakdown: signals(
    6,
    "Names the stack and the first project but nothing about the team or how work is reviewed.",
    40,
  ),
});

// --- challenges ---------------------------------------------------------------
async function insertChallenge(c) {
  const id = randomUUID();
  await sql`insert into challenges (id, job_id, title, description, skill, type, difficulty, time_limit_minutes, language, starter_code, rubric, position, active, custom)
    values (${id}, ${c.jobId}, ${c.title}, ${c.description}, ${c.skill}, ${c.type}, ${c.difficulty}, ${c.minutes}, ${c.language}, ${c.starter}, ${JSON.stringify(c.rubric)}::jsonb, ${c.position}, true, ${c.custom ?? false})`;
  return id;
}
const reactChallenge = await insertChallenge({
  jobId: frontendJob,
  title: "Reusable InvoiceItem row",
  skill: "React",
  type: "frontend",
  difficulty: "medium",
  minutes: 30,
  language: "javascript",
  position: 0,
  description:
    "Write a `useInvoiceTotals(items)` hook that returns subtotal, GST at 18% and the grand total, rounded to two decimals, and never recalculates when `items` is referentially equal. Explain in a comment how you would test it.",
  starter:
    "export function useInvoiceTotals(items) {\n  // items: { quantity: number, unitPrice: number, taxable: boolean }[]\n}\n",
  rubric: [
    "Correct subtotal, GST and total",
    "Memoised on items identity",
    "Handles empty and non-taxable items",
    "Readable, idiomatic hook",
  ],
});
await insertChallenge({
  jobId: frontendJob,
  title: "Flaky checkout test",
  skill: "Playwright",
  type: "frontend",
  difficulty: "medium",
  minutes: 25,
  language: "javascript",
  position: 1,
  description:
    "A Playwright test for the checkout page passes locally and fails one run in five on CI. Rewrite it so it waits on the right signals instead of timeouts, and list the two most likely causes of the flake.",
  starter:
    "import { test, expect } from '@playwright/test';\n\ntest('pays an invoice', async ({ page }) => {\n  await page.goto('/invoices/42');\n  await page.click('text=Pay now');\n  await page.waitForTimeout(3000);\n  expect(await page.textContent('.status')).toBe('Paid');\n});\n",
  rubric: [
    "Replaces fixed waits with assertions on state",
    "Uses role or test-id locators",
    "Names realistic flake causes",
  ],
});
const nodeChallenge = await insertChallenge({
  jobId: backendJob,
  title: "Idempotent payment capture",
  skill: "Node.js",
  type: "backend",
  difficulty: "hard",
  minutes: 45,
  language: "javascript",
  position: 0,
  description:
    "Implement `capturePayment(db, { paymentId, idempotencyKey, amount })` so that retries with the same key return the original result, concurrent calls cannot double-capture, and partial failures leave no half-written rows. Assume Postgres and explain your locking choice.",
  starter:
    "export async function capturePayment(db, input) {\n  // db.query(text, params) returns { rows }\n}\n",
  rubric: [
    "Idempotency key stored with a unique constraint",
    "Transaction with row lock or advisory lock",
    "Clear failure semantics",
    "Readable code",
  ],
});
await insertChallenge({
  jobId: backendJob,
  title: "Settlement reconciliation query",
  skill: "Postgres",
  type: "backend",
  difficulty: "medium",
  minutes: 30,
  language: "sql",
  position: 1,
  description:
    "Given `payments(id, amount, captured_at)` and `settlements(payment_id, amount, settled_at)`, write the query that lists payments captured more than 3 days ago with no settlement or a settlement that differs in amount, ordered by the gap.",
  starter:
    "-- payments(id, amount, captured_at)\n-- settlements(payment_id, amount, settled_at)\n",
  rubric: [
    "Correct outer join and null handling",
    "Amount mismatch included",
    "Sensible ordering and indexes mentioned",
  ],
});
await insertChallenge({
  jobId: dataJob,
  title: "Incremental daily revenue model",
  skill: "SQL",
  type: "data",
  difficulty: "medium",
  minutes: 35,
  language: "sql",
  position: 0,
  description:
    "Write an incremental SQL model for `daily_revenue(day, currency, amount)` from an append-only `events` table so that re-running it for a day is safe and late-arriving events are picked up.",
  starter: "-- events(id, occurred_at, currency, amount_minor, kind)\n",
  rubric: ["Idempotent per day", "Handles late events", "Explains the watermark"],
});
await insertChallenge({
  jobId: dataJob,
  title: "Airflow DAG review",
  skill: "Python",
  type: "data",
  difficulty: "easy",
  minutes: 20,
  language: "python",
  position: 1,
  description:
    "Review the DAG below: point out what makes it unsafe to retry, and rewrite the two tasks so a failed run can be re-triggered without duplicating rows.",
  starter: "from airflow import DAG\n\n# tasks: extract_csv -> load_postgres\n",
  rubric: [
    "Spots the non-idempotent load",
    "Proposes a correct fix",
    "Keeps the DAG readable",
  ],
});

// --- what the seeker has done -----------------------------------------------------
const breakdown = (correctness, quality, edgeCases, readability, strengths, gaps) => ({
  correctness,
  quality,
  edgeCases,
  readability,
  strengths,
  gaps,
});
async function insertSubmission(
  challengeId,
  score,
  submittedDaysAgo,
  code,
  feedback,
  detail,
) {
  await sql`insert into submissions (challenge_id, user_id, status, code, run_output, score, feedback, breakdown, integrity, started_at, submitted_at)
    values (${challengeId}, ${seekerId}, ${"evaluated"}, ${code}, ${"ok"}, ${score}, ${feedback}, ${JSON.stringify(detail)}::jsonb, ${JSON.stringify({ pasteAttempts: 0, tabSwitches: 1, activeSeconds: 1240 })}::jsonb, ${daysAgo(submittedDaysAgo + 0.02)}, ${daysAgo(submittedDaysAgo)})`;
}
await insertSubmission(
  reactChallenge,
  94,
  5,
  "import { useMemo } from 'react';\n\nexport function useInvoiceTotals(items) {\n  return useMemo(() => {\n    const subtotal = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);\n    const taxable = items.filter((i) => i.taxable).reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);\n    const gst = Math.round(taxable * 18) / 100;\n    return { subtotal: round(subtotal), gst, total: round(subtotal + gst) };\n  }, [items]);\n}\n\nconst round = (n) => Math.round(n * 100) / 100;\n",
  "Correct and memoised. Rounds once per figure and handles non-taxable lines. Tests described clearly.",
  breakdown(
    38,
    23,
    19,
    14,
    ["Memoised on items identity", "Rounding handled once"],
    ["Could guard against negative quantities"],
  ),
);
await insertSubmission(
  nodeChallenge,
  68,
  3,
  "export async function capturePayment(db, { paymentId, idempotencyKey, amount }) {\n  await db.query('BEGIN');\n  const seen = await db.query('select result from captures where key = $1', [idempotencyKey]);\n  if (seen.rows[0]) { await db.query('COMMIT'); return seen.rows[0].result; }\n  const result = { paymentId, amount, status: 'captured' };\n  await db.query('insert into captures(key, result) values ($1, $2)', [idempotencyKey, result]);\n  await db.query('COMMIT');\n  return result;\n}\n",
  "The happy path is right, but two concurrent calls with the same key can both pass the select before either inserts. A unique constraint on key plus handling the conflict, or a row lock on the payment, would close that gap. No rollback on failure.",
  breakdown(
    24,
    18,
    12,
    14,
    ["Clear structure", "Idempotency table is the right idea"],
    ["Race between select and insert", "No rollback on error", "Amount never validated"],
  ),
);
await sql`insert into skill_scores (user_id, skill, score, challenge_id, verified_at) values (${seekerId}, ${"React"}, 94, ${reactChallenge}, ${daysAgo(5)})`;
await sql`insert into skill_scores (user_id, skill, score, challenge_id, verified_at) values (${seekerId}, ${"Node.js"}, 68, ${nodeChallenge}, ${daysAgo(3)})`;

// --- applications and their history ------------------------------------------------
async function insertApplication(
  jobId,
  status,
  skillScore,
  appliedDaysAgo,
  events,
  note,
) {
  const id = randomUUID();
  const firstResponse = events.length > 1 ? daysAgo(appliedDaysAgo - 0.4) : null;
  await sql`insert into applications (id, job_id, user_id, status, skill_score, note, applied_at, stage_changed_at, first_response_at)
    values (${id}, ${jobId}, ${seekerId}, ${status}, ${skillScore}, ${note}, ${daysAgo(appliedDaysAgo)}, ${daysAgo(appliedDaysAgo - 0.1 * events.length)}, ${firstResponse})`;
  let from = null;
  for (const [i, [to, reason]] of events.entries()) {
    await sql`insert into application_events (application_id, from_stage, to_stage, reason, actor_id, created_at)
      values (${id}, ${from}, ${to}, ${reason}, ${i === 0 ? seekerId : recruiterId}, ${daysAgo(appliedDaysAgo - 0.4 * i)})`;
    from = to;
  }
  return id;
}
await insertApplication(
  frontendJob,
  "interview",
  94,
  5,
  [
    ["applied", null],
    ["reviewed", "Strong React score, reading the Playwright answer next."],
    ["shortlisted", "Both challenges above the bar; portfolio shows shipped work."],
    ["interview", "Pairing session with the frontend lead on Thursday."],
  ],
  "I rebuilt a similar invoice editor at my last job and can talk through the trade-offs.",
);
const backendApplication = await insertApplication(
  backendJob,
  "interview",
  68,
  2,
  [
    ["applied", null],
    ["interview", "Invited after the talent-pool match; skipping the queue."],
  ],
  null,
);

// --- invitations ---------------------------------------------------------------------
await sql`insert into invites (job_id, user_id, company_id, message, salary_min, salary_max, match_score, status, application_id, responded_at, created_at)
  values (${backendJob}, ${seekerId}, ${companyId}, ${"Your React and Node.js scores line up with how our payments team works. The band below is firm and we interview within a week."}, ${lakhs(30)}, ${lakhs(36)}, 51, ${"accepted"}, ${backendApplication}, ${daysAgo(2)}, ${daysAgo(2.5)})`;
await sql`insert into invites (job_id, user_id, company_id, message, salary_min, salary_max, match_score, status, decline_reason, responded_at, created_at)
  values (${dataJob}, ${seekerId}, ${companyId}, ${"We also have a data role open if pipelines interest you."}, ${lakhs(20)}, ${lakhs(26)}, 34, ${"declined"}, ${"I want to stay on product frontend work for now."}, ${daysAgo(1)}, ${daysAgo(1.5)})`;

// --- one coach thread ---------------------------------------------------------------
const conversationId = randomUUID();
await sql`insert into coach_conversations (id, user_id, title, created_at, updated_at) values (${conversationId}, ${seekerId}, ${"How ready am I for senior frontend roles?"}, ${daysAgo(1)}, ${daysAgo(1)})`;
await sql`insert into coach_messages (conversation_id, role, content, created_at) values (${conversationId}, ${"user"}, ${"How ready am I for senior frontend roles?"}, ${daysAgo(1)})`;
await sql`insert into coach_messages (conversation_id, role, content, sources, tools_used, created_at)
  values (${conversationId}, ${"assistant"}, ${"Across the open senior frontend roles you are about 60% ready. React is verified at 94, TypeScript and CSS are claimed but not yet graded, and Playwright is the gap: the Senior Frontend Engineer role weights it heavily. Take the Playwright challenge next; a score above 70 would move you into the top band."},
    ${JSON.stringify([{ slug: "senior-frontend-engineer", title: "Senior Frontend Engineer", company: "Northwind Labs" }])}::jsonb, ${JSON.stringify(["compare_skills", "search_jobs"])}::jsonb, ${daysAgo(0.99)})`;

const tables = [
  "users",
  "companies",
  "jobs",
  "challenges",
  "submissions",
  "skill_scores",
  "applications",
  "application_events",
  "invites",
  "coach_messages",
];
for (const t of tables) {
  const [{ n }] = await sql.query(`select count(*)::int as n from ${t}`);
  console.log(`${t}: ${n}`);
}
console.log("seeded");
