# TrueApply

> True jobs. True skills. True hiring.

TrueApply is a hiring platform that puts a trust layer between job seekers and recruiters. Candidates prove skills through short, role-specific challenges, then explain their own code in a timed round so the score survives AI assistants; a resume link is optional. Companies can add an AI-allowed review task to a role, where the grade is about catching what an assistant got wrong, and ask finalists for a 15-minute live round. Companies prove their roles are real instead of ghosting applicants. AI scores both sides and keeps the pipeline transparent.

**Live demo:** [trueapply-green.vercel.app](https://trueapply-green.vercel.app)

[![TrueApply in 48 seconds: why hiring is broken, job search with the Reality Score, a graded challenge and the recruiter view](docs/demo.gif)](docs/trueapply-ad.mp4)

▶ [Open the 48-second video in full quality](docs/trueapply-ad.mp4)

![Landing page with job search](docs/screenshots/home.png)

<p>
<img src="docs/screenshots/job-reality-score.png" width="49%" alt="Job page with salary and the Reality Score breakdown"> <img src="docs/screenshots/challenges.png" width="49%" alt="Graded challenges for a role">
</p>
<p>
<img src="docs/screenshots/seeker-dashboard.png" width="49%" alt="Seeker dashboard with verified score, authorship and applications"> <img src="docs/screenshots/career-coach.png" width="49%" alt="Career coach that answers from open roles and verified scores">
</p>

The interface follows the JobNest job-portal design (light, Inter, gradient pill buttons, gradient-ring cards, string-art wave decorations). The waves are crops of the artwork from that Figma file in `public/decor/waves`, shown at 40% opacity; everything else decorative is CSS or inline SVG.

## Stack

- Next.js 16 (App Router, Server Components, Server Actions)
- TypeScript 5, Tailwind CSS v4, shadcn/ui (Radix)
- Clerk for authentication, Zod for validation
- Groq (gpt-oss) for the ghost-job description check, challenge generation and grading
- Resend for application emails, Server-Sent Events for live status
- pgvector on Neon with a local bge-small embedding model for the career coach's retrieval
- Drizzle ORM on Neon Postgres over one kept-alive HTTP/2 connection, Next `"use cache"` with tag revalidation for the public pages and the signed-in account
- Deployed on Vercel

## Getting started

```bash
cp .env.example .env
npm install
npm run db:migrate       # applies drizzle/ migrations to DATABASE_URL
npm run db:seed          # optional demo data around the two test accounts (see below)
npm run dev
```

Fill `.env` with a Neon `DATABASE_URL`, the publishable + secret key from a Clerk application, a Groq API key, a random `CRON_SECRET`, and a Resend key plus `EMAIL_FROM` on a verified domain. `ADMIN_EMAILS` (comma-separated) unlocks `/admin`. Sign-in and sign-up live at `/login` and `/register`; new accounts finish setup at `/onboarding`.

Open http://localhost:3000.

For local demo data, create the two test accounts first (`node --env-file=.env scripts/create-test-user.mjs <email> <password> <role>`), run `npm run db:seed` (`-- --reset` wipes the tables first) and then hit `/api/cron/reindex-jobs` with the `CRON_SECRET` bearer to build the vectors. `DB_LOG=1 npm run dev` prints every SQL statement and round-trip time.

## Scripts

| Script                | What it does                                    |
| --------------------- | ----------------------------------------------- |
| `npm run dev`         | Start the dev server                            |
| `npm run build`       | Production build                                |
| `npm run lint`        | ESLint                                          |
| `npm run type-check`  | `tsc --noEmit`                                  |
| `npm run format`      | Prettier over the repo                          |
| `npm run test`        | Unit tests (Vitest)                             |
| `npm run test:e2e`    | End-to-end tests (Playwright) on the built app  |
| `npm run verify`      | lint + type-check + unit tests + build          |
| `npm run db:migrate`  | Apply `drizzle/` migrations to `DATABASE_URL`   |
| `npm run db:seed`     | Seed demo data (`-- --reset` wipes first)       |
| `npm run db:generate` | Generate SQL migrations from `src/db/schema.ts` |
| `npm run db:push`     | Push the schema straight to the database        |
| `npm run db:studio`   | Open Drizzle Studio                             |

## Tests

`npm run test` runs the unit tests in `tests/unit` with Vitest: the authorship and verified-score formulas, the dashboard maths, the verified-tick rule and the next-step lists.

`npm run test:e2e` runs `tests/e2e` with Playwright against a production build, so run `npm run build` first (and `npx playwright install chromium` once). It starts the built app on port 3001 with email switched off, opens every public page signed out, then signs in as each of the two seeded test accounts and opens every page of that role. It needs the demo data (`npm run db:seed`) and the test accounts' password, read from `E2E_PASSWORD` or from the comment in `.env` that documents the accounts. Set `E2E_BASE_URL` to point it at a server that is already running.

## Project layout

```
src/
├── app/           routes, layouts, metadata (robots, sitemap)
│   ├── (auth)/        /login, /register
│   ├── onboarding/    role + profile setup after sign-up
│   ├── dashboard/     routes a signed-in user to their role's dashboard
│   ├── jobs/          public board, job pages, challenge list
│   ├── challenges/    take a challenge, defend it in the explain-your-code round, see the result
│   ├── u/             public skill portfolios and printable CVs (/u/[handle]/cv)
│   ├── admin/         platform totals, detector accuracy, cron and service health
│   ├── api/cron/      scheduled jobs (expiry, recruiter nudges)
│   ├── api/applications/stream   live status updates (SSE)
│   ├── api/coach/     career coach agent (streams NDJSON)
│   ├── api/jobs/suggest   search typeahead for the job board (JSON)
│   ├── (recruiter)/recruiter/talent   anonymous talent pool, matches, invitations
│   ├── (recruiter)/recruiter/analytics   response time, time to hire, funnel, quality
│   ├── (seeker)/seeker/insights   success rate, score history, percentiles, demand
│   ├── (seeker)/      /seeker/*
│   └── (recruiter)/   /recruiter/*
├── components/
│   ├── ui/        shadcn primitives restyled (pill buttons, rounded cards)
│   ├── layout/    headers, footer, wordmark, skeletons, error state
│   ├── landing/   landing page sections
│   ├── decor/     wave artwork crops (next/image), GitHub mark; public/decor also holds the job-board capture shown on the landing page's laptop
│   ├── charts/    stat band, trend line, donut, columns, segmented bar, meter and bar lists (plain SVG, no chart library)
│   └── motion/    client-side animation wrappers
├── features/      domain code grouped by feature (auth, jobs, challenges, coach, talent)
├── db/            Drizzle schema and Neon client
└── lib/           shared helpers and constants
```
