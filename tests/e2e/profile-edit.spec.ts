import { expect, test } from "@playwright/test";
import { seeker, signIn } from "./helpers";
test("the edit form opens on what was just saved", async ({ page }) => {
  await signIn(page, seeker, "/dashboard");
  await page.goto("/seeker/profile");
  const original = "Frontend engineer who ships";
  const changed = `${original} | Ex- @Google ${Date.now() % 1000}`;
  for (const value of [changed, original]) {
    await page.getByRole("link", { name: "Edit profile" }).click();
    const headline = page.getByLabel("Professional headline");
    await headline.fill(value);
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.waitForURL(/saved=1/);
    await expect(page.locator("h1").first().locator("xpath=..")).toContainText(value);
    await page.getByRole("link", { name: "Edit profile" }).click();
    await expect(page.getByLabel("Professional headline")).toHaveValue(value);
    await page.getByRole("link", { name: "Your profile" }).click();
    await page.waitForURL(/seeker\/profile$/);
  }
});
