import { expect, test, type Page } from "@playwright/test";

/**
 * The Director's deck carries every school's figures, so who can reach it is
 * checked by URL rather than by what the nav happens to show.
 */

const PASSWORD = "sodm12345";

const USERS = {
  director: "director@aaft.test",
  sodmHod: "hod@sodm.test",
  soaDean: "dean.soa@aaft.test",
  faculty: "faculty1@sodm.test",
};

const PERIOD = "2026-09";

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}

/** Fetched from inside the page so the session cookie goes under browser rules. */
async function fetchDeck(page: Page, period = PERIOD) {
  return page.evaluate(async (p) => {
    const response = await fetch(`/api/export/pptx?period=${p}`);
    return {
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      disposition: response.headers.get("content-disposition") ?? "",
      bytes: response.status === 200 ? (await response.arrayBuffer()).byteLength : 0,
    };
  }, period);
}

test("the Director can open the presentation and export it", async ({ page }) => {
  await signIn(page, USERS.director);

  await expect(page.getByRole("link", { name: "Director's Presentation" })).toBeVisible();
  await page.goto("/directors-presentation?period=" + PERIOD);

  await expect(page.getByRole("heading", { name: "Director's Presentation" })).toBeVisible();
  await expect(page.getByText("22 slides")).toBeVisible();
  await expect(page.getByText("11 schools submitted")).toBeVisible();

  // Every slide the export will contain is previewed on the page.
  await expect(page.locator(".deck-slide")).toHaveCount(22);

  const result = await fetchDeck(page);
  expect(result.status).toBe(200);
  expect(result.contentType).toContain("presentationml");
  expect(result.disposition).toContain("AAFT-Monthly-Report-2026-09.pptx");
  expect(result.bytes).toBeGreaterThan(500_000);
});

test("a dean cannot reach the deck or export it", async ({ page }) => {
  await signIn(page, USERS.soaDean);

  await expect(page.getByRole("link", { name: "Director's Presentation" })).toHaveCount(0);

  await page.goto("/directors-presentation");
  await expect(page).toHaveURL(/\/dashboard/);

  expect((await fetchDeck(page)).status).toBe(403);
});

test("plain faculty cannot reach the deck or file a report", async ({ page }) => {
  await signIn(page, USERS.faculty);

  await page.goto("/directors-presentation");
  await expect(page).toHaveURL(/\/dashboard/);
  expect((await fetchDeck(page)).status).toBe(403);

  // Faculty carry a schoolId but not the dean's role, so the form is refused.
  await page.goto("/monthly-report");
  await expect(page.getByText(/only file your own school/i)).toBeVisible();
});

test("a dean sees only their own school's report", async ({ page }) => {
  await signIn(page, USERS.soaDean);

  await page.goto("/monthly-report?period=" + PERIOD);
  await expect(page.getByRole("heading", { name: "Monthly report — SOA" })).toBeVisible();
  // No school picker: that is the Director's control.
  await expect(page.locator('select[name="school"]')).toHaveCount(0);

  // The school is taken from the session, so another school's id in the URL
  // changes nothing.
  await page.goto("/monthly-report?period=" + PERIOD + "&school=someone-elses-id");
  await expect(page.getByRole("heading", { name: "Monthly report — SOA" })).toBeVisible();
});

/** The Director is campus-wide but is not an admin of SODM's records. */
test("the Director cannot reach special care", async ({ page }) => {
  await signIn(page, USERS.director);

  await expect(page.getByRole("link", { name: "Special Care" })).toHaveCount(0);
  await page.goto("/special-care");
  await expect(page).toHaveURL(/\/dashboard/);
});

test("a dean's submission reaches the Director's deck", async ({ page }) => {
  const marker = `Playwright check ${Date.now()}`;

  await signIn(page, USERS.soaDean);
  await page.goto("/monthly-report?period=" + PERIOD);

  await page.fill('input[name="attendancePct"]', "61");
  await page.fill('textarea[name="challenges"]', marker);
  await page.getByRole("button", { name: "Submit to Director" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  // Sign out and back in as the Director to prove it crossed the account line.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");

  await signIn(page, USERS.director);
  await page.goto("/directors-presentation?period=" + PERIOD);
  await expect(page.getByText(marker).first()).toBeVisible();
  await expect(page.getByText("61%").first()).toBeVisible();
});

test("locking a month stops a dean editing it", async ({ page }) => {
  await signIn(page, USERS.director);
  await page.goto("/directors-presentation?period=" + PERIOD);
  await page.getByRole("button", { name: "Lock month" }).click();
  await expect(page.getByRole("button", { name: "Unlock month" })).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");

  await signIn(page, USERS.soaDean);
  await page.goto("/monthly-report?period=" + PERIOD);
  await expect(page.getByText(/has locked/i)).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit to Director" })).toBeDisabled();

  // Leave the month as it was found.
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login");
  await signIn(page, USERS.director);
  await page.goto("/directors-presentation?period=" + PERIOD);
  await page.getByRole("button", { name: "Unlock month" }).click();
  await expect(page.getByRole("button", { name: "Lock month" })).toBeVisible();
});
