import { expect, test, type Page } from "@playwright/test";

import { expectPage, recruiter, seeker, signIn } from "./helpers";

// Every page of the product, against the seeded demo data (npm run db:seed):
// public pages signed out, then each role's pages signed in once. The seed
// gives the role and the seeker fresh ids every time, so their addresses are
// read off the pages instead of being written here.
const role = "Senior Frontend Engineer";
let slug = "";
let jobId = "";
let portfolio = "";

async function hrefOf(page: Page, path: string, selector: string) {
  await page.goto(path, { waitUntil: "load" });
  const href = await page
    .locator(selector)
    .first()
    .getAttribute("href", { timeout: 60_000 });
  expect(href, `${selector} on ${path}`).toBeTruthy();
  return href!;
}

test.beforeAll(async ({ browser }) => {
  const page = await browser.newPage();
  const job = await hrefOf(
    page,
    "/jobs?q=frontend",
    `main a[href^="/jobs/senior-frontend-engineer-"]`,
  );
  slug = job.split("/")[2].split("?")[0];
  await page.close();
});

test.describe("signed out", () => {
  test("landing page", async ({ page }) => {
    await expectPage(page, "/", [
      "Get Hired For What You Can Do",
      "Every Discipline",
      "Top-Scoring Open Roles",
      "Frequently",
    ]);
  });

  test("job board, search and a role", async ({ page }) => {
    await expectPage(page, "/jobs", ["Scored For Realness", "Senior Frontend Engineer"]);
    // Counts change as roles are posted; the search must still find this one.
    await expectPage(page, "/jobs?q=react&remote=1", [
      "open role",
      "Senior Frontend Engineer",
    ]);
    await expectPage(page, `/jobs/${slug}`, ["Reality Score", "Take the challenges"]);
  });

  test("search suggestions", async ({ request }) => {
    const roles = await request.get("/api/jobs/suggest?field=q&q=front");
    expect(roles.status()).toBe(200);
    expect(await roles.text()).toContain("Senior Frontend Engineer");
    const places = await request.get("/api/jobs/suggest?field=location&q=bang");
    expect(await places.text()).toContain("Bengaluru");
  });

  test("sign-in and sign-up forms", async ({ page }) => {
    await expectPage(page, "/login", ["Sign in"]);
    await expectPage(page, "/register?role=recruiter", ["Create your account"]);
  });

  test("unknown page, sitemap and share image", async ({ page, request }) => {
    const missing = await page.goto("/nope");
    expect(missing?.status()).toBe(404);
    expect((await request.get("/sitemap.xml")).status()).toBe(200);
    expect((await request.get("/opengraph-image")).status()).toBe(200);
  });

  test("signed-in areas send visitors to sign in", async ({ page }) => {
    await page.goto("/seeker/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await page.goto("/recruiter/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("seeker", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    await signIn(page, seeker, "/seeker/dashboard");
  });
  test.afterAll(() => page?.close());

  test("overview", async () => {
    await expectPage(page, "/seeker/dashboard", [
      "Frontend engineer who ships",
      "Scores over time",
      "Applications by stage",
      "Your skills and the market",
      "Next steps",
      "Career coach",
    ]);
    await expect(page.locator("h1 [title^='Verified']")).toBeVisible();
    await expect(page.locator("header a[aria-current=page]")).toHaveText("Overview");
    portfolio =
      (await page.locator(`main a[href^="/u/"]`).first().getAttribute("href")) ?? "";
  });

  test("applications, invites and insights", async () => {
    await expectPage(page, "/seeker/applications", [
      "Backend Engineer, Payments",
      "Interview",
      "asked for a live round",
    ]);
    await expectPage(page, "/seeker/invites", ["Invites"]);
    await expectPage(page, "/seeker/insights", ["React"]);
  });

  test("coach opens with a question typed and not sent", async () => {
    await expectPage(page, "/seeker/coach", ["Career advice from your"]);
    await expectPage(
      page,
      "/seeker/coach?q=Which+roles+fit+me",
      ["Career advice from your"],
      {
        values: [["form textarea", "Which roles fit me"]],
      },
    );
  });

  test("profile is read-only, its form holds the same, settings has the switches", async () => {
    await expectPage(page, "/seeker/profile", [
      "Frontend engineer who ships",
      "Profile strength",
      "Email, not shared",
      "Printable CV",
      "Who can see what",
    ]);
    // The seeded seeker fills every part, so the tick shows, not the warning.
    await expect(page.locator("h1 [title^='Verified']")).toBeVisible();
    // Read-only apart from the cover image picker.
    await expect(page.locator("main input:not([type=file]), main textarea")).toHaveCount(
      0,
    );
    await expect(page.locator("main")).toContainText("Add cover image");
    await expect(page.locator("header a[aria-current=page]")).toHaveText("Profile");

    await expectPage(page, "/seeker/profile/edit", ["Edit your profile"], {
      values: [
        ["input[name=headline]", "Frontend engineer who ships"],
        ["input[name=phone]", "+91 90000 00000"],
      ],
    });
    // The sign-in address is shown, not offered as a field to type in.
    await expect(page.locator("#email")).toContainText(seeker);
    await expect(page.locator("input#email")).toHaveCount(0);

    await expectPage(page, "/seeker/settings", [
      "Your profile",
      "Let companies discover me",
      "Email notifications",
      "Manage account",
    ]);
    await expect(page.locator("input[name=emailUpdates]")).toBeChecked();
  });

  test("a role's challenges and the apply page", async () => {
    await expectPage(page, `/jobs/${slug}/challenges`, ["Reusable InvoiceItem row"]);
    await expectPage(page, `/jobs/${slug}/apply`, ["94"]);
  });

  test("/dashboard goes to the seeker overview, never the recruiter's", async () => {
    await expectPage(page, "/dashboard", ["Frontend engineer who ships"], {
      urlHas: "/seeker/dashboard",
    });
    await page.goto("/recruiter/dashboard");
    await expect(page).toHaveURL(/\/seeker\/dashboard/);
  });
});

test.describe("recruiter", () => {
  test.describe.configure({ mode: "serial" });
  let page: Page;

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    await signIn(page, recruiter, "/recruiter/dashboard");
  });
  test.afterAll(() => page?.close());

  test("overview", async () => {
    await expectPage(page, "/recruiter/dashboard", [
      "Northwind Labs",
      "Response pledge",
      "Next steps",
      "Last 8 weeks",
      "Pipeline right now",
      "Your roles",
      "Work you received",
    ]);
  });

  test("roles: list, new, detail and edit", async () => {
    await expectPage(page, "/recruiter/jobs", [
      "Senior Frontend Engineer",
      "Backend Engineer, Payments",
      "Data Engineer",
    ]);
    const detail = await page
      .locator(`main a[href^="/recruiter/jobs/"]`, { hasText: role })
      .first()
      .getAttribute("href");
    jobId = detail!.split("/")[3];
    await expectPage(page, "/recruiter/jobs/new", ["Role title"]);
    await expectPage(page, `/recruiter/jobs/${jobId}`, ["Reusable InvoiceItem row"]);
    await expectPage(page, `/recruiter/jobs/${jobId}/edit`, ["Edit role"], {
      values: [["input[name=title]", role]],
    });
  });

  test("applicants and submissions show the candidate with the tick", async () => {
    await expectPage(page, `/recruiter/jobs/${jobId}/applicants`, ["94", "Live score"]);
    await expect(page.locator("h2 [title^='Verified']").first()).toBeVisible();
    await expectPage(page, `/recruiter/jobs/${jobId}/submissions`, [
      "Reusable InvoiceItem row",
      "Live round",
    ]);
    await expect(page.locator("h2 [title^='Verified']").first()).toBeVisible();
  });

  test("matches, talent pool and invitations", async () => {
    await expectPage(page, `/recruiter/jobs/${jobId}/matches`, ["match"]);
    await expectPage(page, "/recruiter/talent", ["React"]);
    await expectPage(page, "/recruiter/invites", ["Backend Engineer, Payments"]);
    // The accepted invitation shows a name and a tick; the declined one stays
    // anonymous and has neither.
    await expect(page.locator("h2 [title^='Verified']")).toHaveCount(1);
  });

  test("analytics, company page, settings and admin", async () => {
    await expectPage(page, "/recruiter/analytics", ["Senior Frontend Engineer"]);
    await expectPage(page, "/recruiter/company", [
      "Your company page, as candidates see it",
      "How we hire",
      "Hiring team",
    ]);
    await expectPage(page, "/recruiter/company/edit", ["Tell candidates who you"], {
      values: [["input[name=name]", "Northwind Labs"]],
    });
    await expectPage(page, "/recruiter/settings", ["You and your", "hiring team"]);
    await expectPage(page, "/admin", ["Reality"]);
  });

  test("the public company page lists its open roles", async () => {
    await page.goto("/recruiter/company");
    const href = await page
      .locator('main a[href^="/companies/"]')
      .first()
      .getAttribute("href");
    expect(href, "the company page links to its public view").toMatch(/^\/companies\//);
    await expectPage(page, href!, ["Northwind Labs", "Open roles", role]);
  });

  test("/dashboard goes to the recruiter overview, never the seeker's", async () => {
    await expectPage(page, "/dashboard", ["Northwind Labs"], {
      urlHas: "/recruiter/dashboard",
    });
    await page.goto("/seeker/dashboard");
    await expect(page).toHaveURL(/\/recruiter\/dashboard/);
  });
});

// Declared last so the seeker's overview has already given up the address.
test.describe("public profile, signed out", () => {
  test("portfolio and CV carry the verified tick", async ({ page }) => {
    expect(portfolio, "the overview links to the public portfolio").toMatch(/^\/u\//);
    await expectPage(page, portfolio, [
      "Test Seeker",
      "What Test has proven",
      "Work and study",
    ]);
    await expect(page.locator("h1 [title^='Verified']")).toBeVisible();
    await expectPage(page, `${portfolio}/cv`, ["Test Seeker", "Generated by"]);
    await expect(page.locator("h1 [title^='Verified']")).toBeVisible();
  });
});
