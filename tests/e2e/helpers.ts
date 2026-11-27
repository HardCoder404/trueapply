import { readFileSync } from "node:fs";

import { expect, type Page } from "@playwright/test";

export const seeker = "seeker+clerk_test@example.com";
export const recruiter = "hr+clerk_test@northwindlabs.com";

// The two Clerk test accounts share one password. It comes from
// E2E_PASSWORD, or from the comment at the bottom of .env that documents the
// accounts ("# email / password"), so it never has to be written down twice.
function password() {
  if (process.env.E2E_PASSWORD) return process.env.E2E_PASSWORD;
  try {
    for (const line of readFileSync(".env", "utf8").split("\n")) {
      if (line.startsWith("#") && line.includes("@") && line.includes(" / "))
        return line.slice(line.indexOf(" / ") + 3).trim();
    }
  } catch {
    // No .env here: fall through to the error below.
  }
  throw new Error("Set E2E_PASSWORD to the test accounts' password.");
}

// Signs in through the real Clerk form. Test addresses (+clerk_test) accept
// the fixed code 424242 when Clerk asks for a second step.
export async function signIn(page: Page, email: string, lands: string) {
  await page.goto("/login", { waitUntil: "domcontentloaded" });
  await page.fill("input[name=identifier]", email);
  await page.click("button.cl-formButtonPrimary");
  await page.fill("input[name=password]", password());
  await page.click("button.cl-formButtonPrimary");
  const code = page
    .locator("input.cl-otpCodeFieldInput, input[autocomplete='one-time-code']")
    .first();
  try {
    await code.waitFor({ timeout: 15_000 });
    await code.click();
    await page.keyboard.type("424242", { delay: 60 });
  } catch {
    // No second step this time.
  }
  await page.waitForURL(`**${lands}`, { timeout: 40_000 });
}

const broken = [
  "Something went wrong",
  "Application error",
  "This page could not be found",
  "Internal Server Error",
  "Unhandled Runtime Error",
  "hit an error",
];

// Opens a page and waits for the text that proves its data arrived; streamed
// sections can take a while on a cold server.
export async function expectPage(
  page: Page,
  path: string,
  texts: string[],
  options: { urlHas?: string; values?: Array<[selector: string, value: string]> } = {},
) {
  const response = await page.goto(path, { waitUntil: "load" });
  expect(response?.status(), `${path} status`).toBe(200);
  const body = page.locator("body");
  for (const text of texts) {
    await expect(body, `${path} shows "${text}"`).toContainText(text, {
      timeout: 60_000,
      ignoreCase: true,
    });
  }
  for (const text of broken) {
    await expect(body, `${path} is not an error page`).not.toContainText(text);
  }
  for (const [selector, value] of options.values ?? []) {
    await expect(page.locator(selector).first()).toHaveValue(value);
  }
  if (options.urlHas) expect(page.url()).toContain(options.urlHas);
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width, `${path} has no sideways scroll`).toBeLessThanOrEqual(
    page.viewportSize()!.width,
  );
}
