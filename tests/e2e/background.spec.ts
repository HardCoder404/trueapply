import { expect, test } from "@playwright/test";

import { seeker, signIn } from "./helpers";

// Adds a project from the profile page, edits it, checks the public portfolio
// shows it as self-reported, then deletes it again so the account is as before.
test("a seeker adds, edits and deletes a project", async ({ page }) => {
  test.setTimeout(120_000);
  const name = `Playwright project ${Date.now()}`;
  await signIn(page, seeker, "/dashboard");
  await page.goto("/seeker/profile");

  const projects = page.locator("#projects");
  const dialog = page.getByRole("dialog");

  // A run that failed halfway leaves its project behind; clear those first.
  const leftovers = projects
    .getByRole("listitem")
    .filter({ hasText: /^Playwright project \d+/ });
  while ((await leftovers.count()) > 0) {
    await leftovers.first().getByRole("button", { name: "Edit project" }).click();
    await dialog.getByRole("button", { name: "Delete project" }).click();
    await dialog.getByRole("button", { name: "Delete for good" }).click();
    await expect(dialog).toBeHidden({ timeout: 20_000 });
  }
  await projects.getByRole("button", { name: "Add project" }).click();
  await dialog.getByLabel("Project name").fill(name);
  await dialog.getByLabel("Live link").fill("not a link");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByText("Use a full link starting with https://")).toBeVisible();
  await expect(dialog.getByLabel("Project name")).toHaveValue(name);

  await dialog.getByLabel("Live link").fill("https://example.com");
  await dialog.getByLabel("Skills").fill("React, TypeScript");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  const item = projects.getByRole("listitem").filter({ hasText: name });
  await expect(item).toContainText("React, TypeScript");

  await item.getByRole("button", { name: "Edit project" }).click();
  await dialog.getByLabel("What it does").fill("Made by the end-to-end test.");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();
  await expect(item).toContainText("Made by the end-to-end test.");

  const handle = await page
    .getByRole("link", { name: /Public portfolio/ })
    .first()
    .getAttribute("href");
  await page.goto(handle!);
  await expect(page.locator("#projects")).toContainText(name);
  await expect(page.locator("#projects")).toContainText("Self-reported");
  // Read-only there: no way to add, edit or delete. ("+3 skills" is a
  // button too, so only the editing ones are counted.)
  await expect(
    page.locator("#projects").getByRole("button", { name: /^(Add|Edit) project/ }),
  ).toHaveCount(0);

  await page.goto("/seeker/profile");
  await item.getByRole("button", { name: "Edit project" }).click();
  await dialog.getByRole("button", { name: "Delete project" }).click();
  await dialog.getByRole("button", { name: "Delete for good" }).click();
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await expect(page.getByText(name)).toHaveCount(0);
});
