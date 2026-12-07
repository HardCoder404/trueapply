// Fills one recruiter's company with demo hiring data: a complete company
// page, roles in every state, candidates at every stage with their graded
// work, and invitations. Run it again and it replaces what it made before.
//
//   node --env-file=.env scripts/seed-demo-company.mjs recruiter@company.com
//
// The candidates are made up and cannot sign in; their emails end in
// @demo.trueapply.test so they are easy to find and remove.
import { randomUUID } from "node:crypto";

import { neon } from "@neondatabase/serverless";

const email = process.argv[2];
if (!email) {
  console.error("Usage: seed-demo-company.mjs <recruiter email>");
  process.exit(1);
}

const sql = neon(process.env.DATABASE_URL);
const dayMs = 86_400_000;
const daysAgo = (days) => new Date(Date.now() - days * dayMs);
const daysAhead = (days) => new Date(Date.now() + days * dayMs);
const lakhs = (n) => Math.round(n * 100_000);
const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const [recruiter] = await sql`select id, name, company_id from users where email = ${email} and role = 'recruiter'`;
if (!recruiter?.company_id) {
  console.error(`No recruiter with a company signed up as ${email}`);
  process.exit(1);
}
const companyId = recruiter.company_id;
const [company] = await sql`select name, domain from companies where id = ${companyId}`;

// --- clear what an earlier run made ---------------------------------------------
const demoDomain = "demo.trueapply.test";
const demoTitles = [
  "Full Stack Developer (React + Node)",
  "QA Automation Engineer",
  "Data Analyst",
  "DevOps Engineer",
  "Frontend Developer Intern",
];
await sql`delete from jobs where company_id = ${companyId} and title = any(${demoTitles})`;
await sql`delete from users where email like ${`%@${demoDomain}`}`;

// --- the company page -------------------------------------------------------------
const website = company.domain ? `https://${company.domain}` : null;
await sql`update companies set
  tagline = ${"Tech hiring and delivery teams for India's growing companies"},
  about = ${`${company.name} builds and runs engineering teams for product companies across India: full stack, QA, data and platform engineers who join a client's team and ship with them from week one.\n\nWe hire for our own delivery teams through TrueApply because a verified skill score tells us more than a resume does. Every applicant gets an answer within a week, with a reason.`},
  kind = ${"services"},
  funding_stage = ${"public"},
  founded_year = ${2007},
  size = ${"1000+"},
  industry = ${"Consulting"},
  headquarters = ${"Bengaluru, India"},
  offices = ${["Hyderabad", "Pune", "Gurugram", "Chennai"]},
  website = ${website},
  linkedin_url = ${"https://www.linkedin.com/company/quess-corp-limited/"},
  benefits = ${["Health insurance", "Flexible hours", "Learning budget", "Paid parental leave", "Meals at office", "Certification reimbursement"]},
  tech_stack = ${["TypeScript", "React", "Node.js", "Java", "Spring Boot", "Postgres", "Playwright", "AWS", "Kubernetes", "Python"]},
  values = ${JSON.stringify([
    { title: "Answer everyone", detail: "Every applicant hears back within seven days, with a reason." },
    { title: "Skills over pedigree", detail: "We read the verified score before the college name." },
    { title: "Grow in the role", detail: "A learning budget and a certification paid for every year." },
  ])}::jsonb,
  hiring_process = ${JSON.stringify([
    { title: "Challenge on TrueApply", detail: "The skills on the role, graded the moment you submit." },
    { title: "Recruiter call", detail: "20 minutes on pay, notice period and the team you would join." },
    { title: "Technical interview", detail: "60 minutes with two engineers, starting from your challenge code." },
    { title: "Client team chat", detail: "Meet the lead you would work with day to day." },
    { title: "Offer", detail: "In writing within three working days of the last round." },
  ])}::jsonb
  where id = ${companyId}`;
await sql`update users set job_title = coalesce(job_title, ${"Talent acquisition lead"}) where id = ${recruiter.id}`;

// --- candidates --------------------------------------------------------------------
const people = [
  ["Ananya Iyer", "Full stack engineer, React and Node", "Software engineer at a SaaS startup", "Bengaluru", "mid", { React: 88, "Node.js": 84, TypeScript: 86 }],
  ["Rohit Sharma", "Backend-leaning full stack developer", "Developer at an e-commerce company", "Pune", "mid", { "Node.js": 82, Postgres: 79, React: 74 }],
  ["Meera Nair", "Frontend engineer who cares about tests", "Frontend engineer at a fintech", "Kochi", "junior", { React: 79, Playwright: 81, SQL: 70 }],
  ["Karan Mehta", "QA engineer moving into full stack", "QA engineer at an IT services firm", "Hyderabad", "mid", { Playwright: 86, JavaScript: 80, React: 72 }],
  ["Sneha Reddy", "Developer, two years in web apps", "Associate engineer", "Hyderabad", "junior", { React: 71, JavaScript: 75, Playwright: 68 }],
  ["Vikram Singh", "Java developer learning Node", "Software engineer at a bank", "Gurugram", "mid", { "Node.js": 65, Java: 82, SQL: 66 }],
  ["Arjun Das", "Final year computer science student", "Student, NIT Durgapur", "Kolkata", "intern", { SQL: 58, Python: 64, React: 48 }],
  ["Ishita Gupta", "Data and analytics, SQL first", "Analyst at a consulting firm", "Delhi", "junior", { SQL: 83, Python: 77, React: 69 }],
];
const notices = ["immediate", "15-days", "30-days", "60-days"];
const modes = ["hybrid", "remote", "onsite", "any"];
const seekers = {};
for (const [index, [name, headline, position, city, level, scores]] of people.entries()) {
  const id = randomUUID();
  const first = name.split(" ")[0].toLowerCase();
  await sql`insert into users (id, clerk_id, email, name, handle, role, email_verified, created_at)
    values (${id}, ${`demo_${id}`}, ${`${first}@${demoDomain}`}, ${name}, ${`${slugify(name)}-${id.slice(0, 6)}`}, ${"seeker"}, true, ${daysAgo(60 - index)})`;
  await sql`insert into seeker_profiles (user_id, headline, current_position, bio, skills, location, experience_level, notice_period, work_mode, preferred_roles, phone, discoverable, education)
    values (${id}, ${headline}, ${position},
      ${`${headline}. I like small teams, clear reviews and shipping things people use every day.`},
      ${Object.keys(scores)}, ${city}, ${level}, ${notices[index % notices.length]}, ${modes[index % modes.length]},
      ${["Full Stack Developer", "Frontend Engineer"]}, ${`+91 90000 0000${index}`}, true,
      ${JSON.stringify([{ id: randomUUID(), school: "Visvesvaraya Technological University", domain: "vtu.ac.in", degree: "B.E.", field: "Computer Science", start: "2016-08", end: "2020-06", grade: null, description: null }])}::jsonb)`;
  seekers[name] = { id, scores };
}

// --- roles -----------------------------------------------------------------------------
const signals = (description, deadlineDays) => [
  { key: "description", label: "Description is specific", points: description, max: 20, detail: "Names the team, the stack and the first months of work." },
  { key: "salary", label: "Salary range disclosed", points: 20, max: 20, detail: "A tight, published range." },
  { key: "deadline", label: "Realistic deadline", points: 10, max: 10, detail: `Closes in ${deadlineDays} days.` },
  { key: "domain", label: "Verified company domain", points: 15, max: 15, detail: "The recruiter signed up with a company email." },
  { key: "response-rate", label: "Company responds to applicants", points: 16, max: 20, detail: "Answers most applicants within the week." },
  { key: "hires", label: "Has hired through TrueApply", points: 10, max: 15, detail: "Hired through the platform before." },
];

async function insertJob(job) {
  const id = randomUUID();
  const score = job.status === "draft" ? null : signals(job.descriptionPoints, job.deadlineDays).reduce((sum, s) => sum + s.points, 0);
  await sql`insert into jobs (id, slug, title, description, salary_min, salary_max, location, remote, workplace, employment_type, experience_min, experience_max, openings, department, skills, deadline, company_id, reality_score, reality_breakdown, status, published_at, created_at)
    values (${id}, ${`${slugify(job.title)}-${id.slice(0, 6)}`}, ${job.title}, ${job.description}, ${lakhs(job.from)}, ${lakhs(job.to)}, ${job.location}, ${job.workplace === "remote"}, ${job.workplace}, ${job.type}, ${job.expMin}, ${job.expMax}, ${job.openings}, ${job.department}, ${job.skills}, ${daysAhead(job.deadlineDays)}, ${companyId}, ${score}, ${score == null ? null : JSON.stringify(signals(job.descriptionPoints, job.deadlineDays))}::jsonb, ${job.status}, ${job.status === "draft" ? null : daysAgo(job.publishedDaysAgo)}, ${daysAgo(job.publishedDaysAgo + 1)})`;
  return id;
}

const fullStack = await insertJob({
  title: "Full Stack Developer (React + Node)",
  department: "Engineering",
  description:
    "Join a six-person delivery team building the customer portal for a large insurance client. The front end is React 19 with TypeScript; the services are Node.js on Postgres, deployed to AWS.\n\nIn your first three months you will ship the claims tracker, move two legacy pages to the new design system, and own the end-to-end tests for both. Code is reviewed within a day and you pair with the tech lead every week.\n\nWe publish the salary band and answer every applicant within seven days.",
  from: 12, to: 18, location: "Bengaluru", workplace: "hybrid", type: "full_time", expMin: 2, expMax: 5, openings: 3,
  skills: ["React", "Node.js", "TypeScript", "Postgres"], deadlineDays: 21, publishedDaysAgo: 48, descriptionPoints: 18, status: "open",
});
const qa = await insertJob({
  title: "QA Automation Engineer",
  department: "Quality",
  description:
    "Own test automation for a retail client's ordering app. You will write and maintain Playwright suites, cut flaky tests, and get the regression run under fifteen minutes on CI.\n\nYou will work with four developers and a product manager, and decide with them what is tested where. Experience with JavaScript and SQL is enough; we teach the rest.",
  from: 7, to: 11, location: "Hyderabad", workplace: "on_site", type: "full_time", expMin: 1, expMax: 4, openings: 2,
  skills: ["Playwright", "JavaScript", "SQL"], deadlineDays: 28, publishedDaysAgo: 30, descriptionPoints: 16, status: "open",
});
const data = await insertJob({
  title: "Data Analyst",
  department: "Analytics",
  description:
    "Build the weekly reporting a staffing operations team runs on: SQL over Postgres, a little Python, and dashboards people actually open. Your first project is replacing three spreadsheets with one model finance can trust.",
  from: 6, to: 9, location: "Remote (India)", workplace: "remote", type: "full_time", expMin: 0, expMax: 2, openings: 1,
  skills: ["SQL", "Python"], deadlineDays: 35, publishedDaysAgo: 16, descriptionPoints: 12, status: "open",
});
await insertJob({
  title: "DevOps Engineer",
  department: "Platform",
  description:
    "Run the AWS and Kubernetes platform under four client projects: Terraform for everything, GitHub Actions for delivery, and an on-call rota of one week in five. You will cut deploy time and own cost reviews every month.",
  from: 15, to: 22, location: "Pune", workplace: "hybrid", type: "full_time", expMin: 3, expMax: 6, openings: 1,
  skills: ["AWS", "Kubernetes", "Terraform"], deadlineDays: 30, publishedDaysAgo: 0, descriptionPoints: 15, status: "draft",
});
const intern = await insertJob({
  title: "Frontend Developer Intern",
  department: "Engineering",
  description:
    "A six-month paid internship on the internal tools team. You will build React screens from designs, write tests for them, and get a code review on every pull request. Strong interns join full time.",
  from: 3, to: 4, location: "Bengaluru", workplace: "on_site", type: "internship", expMin: 0, expMax: 0, openings: 2,
  skills: ["React", "CSS"], deadlineDays: 2, publishedDaysAgo: 55, descriptionPoints: 14, status: "closed",
});

// --- challenges --------------------------------------------------------------------------
const challengeIds = {};
async function insertChallenge(jobId, skill, title, type, minutes, position, description) {
  const id = randomUUID();
  await sql`insert into challenges (id, job_id, title, description, skill, type, difficulty, time_limit_minutes, language, starter_code, rubric, position, active)
    values (${id}, ${jobId}, ${title}, ${description}, ${skill}, ${type}, ${"medium"}, ${minutes}, ${type === "data" ? "sql" : "javascript"}, ${"// your code\n"}, ${JSON.stringify(["Correct result", "Handles edge cases", "Readable code"])}::jsonb, ${position}, true)`;
  challengeIds[`${jobId}:${skill}`] = id;
  return id;
}
await insertChallenge(fullStack, "React", "Claims list with filters", "frontend", 30, 0, "Build a `ClaimsList` component that filters claims by status and search text, keeps the filter in the URL, and shows an empty state. Explain how you would test it.");
await insertChallenge(fullStack, "Node.js", "Paginated claims API", "backend", 35, 1, "Write an Express handler for `GET /claims` with cursor pagination over Postgres, stable ordering and a clear error for a bad cursor.");
await insertChallenge(qa, "Playwright", "Fix a flaky checkout test", "frontend", 25, 0, "A checkout test fails one run in five on CI. Rewrite it to wait on real signals instead of timeouts, and name the two likely causes.");
await insertChallenge(qa, "SQL", "Find orders stuck in payment", "data", 20, 1, "List orders that have been in `payment_pending` for over an hour with no matching payment event, oldest first.");
await insertChallenge(data, "SQL", "Weekly placements report", "data", 30, 0, "From `placements(id, client, started_on, ended_on, rate)` write the weekly active-placements count and revenue for the last 12 weeks.");
await insertChallenge(data, "Python", "Clean a messy CSV", "data", 25, 1, "Load a timesheet CSV with mixed date formats and duplicate rows, clean it, and return hours per person per week.");
await insertChallenge(intern, "React", "Accessible tabs", "frontend", 25, 0, "Build a tabs component that works with the keyboard and a screen reader.");

// --- applications, with the graded work behind each ----------------------------------------
const skillsOf = { [fullStack]: ["React", "Node.js"], [qa]: ["Playwright", "SQL"], [data]: ["SQL", "Python"], [intern]: ["React"] };
const stageOrder = ["applied", "reviewed", "shortlisted", "interview", "offered", "hired"];
const reasons = {
  reviewed: "Read the challenge code; clear and tested.",
  shortlisted: "Above the bar on both challenges.",
  interview: "Technical interview booked with the team lead.",
  offered: "Strong interview. Offer sent at the top of the band.",
  hired: "Offer accepted. Joins on the first of next month.",
};
const scored = new Set();

async function apply(jobId, name, stage, appliedDaysAgo, rejectReason) {
  const person = seekers[name];
  const skills = skillsOf[jobId];
  const scores = skills.map((skill) => person.scores[skill] ?? 60);
  const skillScore = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  for (const [i, skill] of skills.entries()) {
    const challengeId = challengeIds[`${jobId}:${skill}`];
    const score = scores[i];
    const at = daysAgo(appliedDaysAgo + 0.2 + i * 0.05);
    await sql`insert into submissions (challenge_id, user_id, status, code, run_output, score, code_score, authorship, feedback, integrity, started_at, submitted_at)
      values (${challengeId}, ${person.id}, ${"evaluated"}, ${"// submitted solution\n"}, ${"ok"}, ${score}, ${score}, ${Math.min(97, 62 + (score % 30))},
        ${score >= 75 ? "Correct and readable; edge cases handled." : "Works on the happy path; misses some edge cases."},
        ${JSON.stringify({ pasteAttempts: 0, tabSwitches: score % 3, activeSeconds: 1200 + score * 4 })}::jsonb, ${new Date(at.getTime() - 1_800_000)}, ${at})`;
    if (!scored.has(`${person.id}:${skill}`)) {
      scored.add(`${person.id}:${skill}`);
      await sql`insert into skill_scores (user_id, skill, score, challenge_id, verified_at) values (${person.id}, ${skill}, ${score}, ${challengeId}, ${at})`;
    }
  }

  const reached = stage === "rejected" ? (rejectReason.after ?? "applied") : stage;
  const path = stageOrder.slice(0, stageOrder.indexOf(reached) + 1);
  if (stage === "rejected") path.push("rejected");
  const step = Math.min(2.5, (appliedDaysAgo - 0.2) / Math.max(1, path.length));
  const when = (i) => daysAgo(appliedDaysAgo - step * i);

  const id = randomUUID();
  await sql`insert into applications (id, job_id, user_id, status, skill_score, note, reason, applied_at, stage_changed_at, first_response_at)
    values (${id}, ${jobId}, ${person.id}, ${stage}, ${skillScore},
      ${"I have built something close to this before and would like to talk it through."},
      ${stage === "rejected" ? rejectReason.text : null},
      ${when(0)}, ${when(path.length - 1)}, ${path.length > 1 ? when(1) : null})`;
  let from = null;
  for (const [i, to] of path.entries()) {
    await sql`insert into application_events (application_id, from_stage, to_stage, reason, actor_id, created_at)
      values (${id}, ${from}, ${to}, ${to === "rejected" ? rejectReason.text : i === 0 ? null : reasons[to]}, ${i === 0 ? person.id : recruiter.id}, ${when(i)})`;
    from = to;
  }
  return id;
}

await apply(fullStack, "Ananya Iyer", "hired", 40);
await apply(fullStack, "Rohit Sharma", "offered", 30);
const meeraApplication = await apply(fullStack, "Meera Nair", "interview", 20);
await apply(fullStack, "Karan Mehta", "shortlisted", 12);
await apply(fullStack, "Sneha Reddy", "applied", 2);
await apply(fullStack, "Vikram Singh", "applied", 6);
await apply(fullStack, "Arjun Das", "rejected", 26, { text: "The role needs two years of production work; apply again for the internship next term.", after: "reviewed" });
await apply(qa, "Karan Mehta", "interview", 18);
await apply(qa, "Sneha Reddy", "reviewed", 9);
await apply(qa, "Ishita Gupta", "applied", 1);
await apply(qa, "Vikram Singh", "rejected", 22, { text: "Strong Java, but the role is day-to-day Playwright and the test score was below our bar.", after: "applied" });
await apply(data, "Meera Nair", "applied", 3);
await apply(data, "Ishita Gupta", "shortlisted", 10);
await apply(data, "Arjun Das", "applied", 0.3);
await apply(intern, "Arjun Das", "hired", 52);
await apply(intern, "Sneha Reddy", "rejected", 50, { text: "We filled both seats; your score put you on the shortlist for the next batch.", after: "shortlisted" });

// --- invitations ------------------------------------------------------------------------------
await sql`insert into invites (job_id, user_id, company_id, message, salary_min, salary_max, match_score, status, application_id, responded_at, created_at)
  values (${fullStack}, ${seekers["Meera Nair"].id}, ${companyId}, ${"Your React and Playwright scores match how this team works. The band is firm and we interview within a week."}, ${lakhs(13)}, ${lakhs(17)}, 78, ${"accepted"}, ${meeraApplication}, ${daysAgo(20.2)}, ${daysAgo(21)})`;
await sql`insert into invites (job_id, user_id, company_id, message, salary_min, salary_max, match_score, status, responded_at, created_at)
  values (${data}, ${seekers["Rohit Sharma"].id}, ${companyId}, ${"Your Postgres score stood out. Interested in an analytics role?"}, ${lakhs(7)}, ${lakhs(9)}, 64, ${"pending"}, ${null}, ${daysAgo(2)})`;
await sql`insert into invites (job_id, user_id, company_id, message, salary_min, salary_max, match_score, status, decline_reason, responded_at, created_at)
  values (${qa}, ${seekers["Ananya Iyer"].id}, ${companyId}, ${"We think you would make our test suite much better."}, ${lakhs(9)}, ${lakhs(11)}, 58, ${"declined"}, ${"I want to stay in feature work rather than move to QA."}, ${daysAgo(8)}, ${daysAgo(9)})`;

const [counts] = await sql`select
  (select count(*)::int from jobs where company_id = ${companyId}) as roles,
  (select count(*)::int from applications a join jobs j on j.id = a.job_id where j.company_id = ${companyId}) as applications,
  (select count(*)::int from invites where company_id = ${companyId}) as invites`;
console.log(`${company.name}: ${counts.roles} roles, ${counts.applications} applications, ${counts.invites} invites`);
