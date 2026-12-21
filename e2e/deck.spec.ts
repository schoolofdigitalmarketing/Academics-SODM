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

/**
 * A fresh production database has no Director and no dean attached to a school,
 * so Users & access has to be able to make both. The school belongs to a
 * Dean/HOD alone: moving someone out of that role must drop it rather than
 * leave a stale attachment behind.
 */
test("Users & access can set the Director role and a dean's school", async ({ page }) => {
  await signIn(page, USERS.sodmHod);
  await page.goto("/users");

  // The role list has to offer Director, or no Director can ever be created.
  await page.getByRole("link", { name: "Add user" }).click();
  await expect(page.locator('select[name="role"] option[value="DIRECTOR"]')).toHaveCount(1);

  // Selecting Director disables the school picker: the Director covers them all.
  await page.selectOption('select[name="role"]', "DIRECTOR");
  await expect(page.locator('select[name="schoolId"]')).toBeDisabled();
  await page.selectOption('select[name="role"]', "ADMIN");
  await expect(page.locator('select[name="schoolId"]')).toBeEnabled();

  // The seeded SOA dean: moving them to Faculty must clear the school.
  await page.goto("/users");
  await page.getByRole("row", { name: new RegExp(USERS.soaDean) })
    .getByRole("link", { name: "Manage" })
    .click();
  await expect(page.locator('select[name="schoolId"]')).toHaveValue(/.+/);
  const school = await page.locator('select[name="schoolId"]').inputValue();

  await page.selectOption('select[name="role"]', "FACULTY");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL("**/users");

  await page.getByRole("row", { name: new RegExp(USERS.soaDean) })
    .getByRole("link", { name: "Manage" })
    .click();
  await expect(page.locator('select[name="schoolId"]')).toHaveValue("");

  // Put the dean back, so the rest of the suite finds the month as it was.
  await page.selectOption('select[name="role"]', "ADMIN");
  await page.selectOption('select[name="schoolId"]', school);
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForURL("**/users");

  await page.getByRole("row", { name: new RegExp(USERS.soaDean) })
    .getByRole("link", { name: "Manage" })
    .click();
  await expect(page.locator('select[name="schoolId"]')).toHaveValue(school);
  await expect(page.locator('select[name="role"]')).toHaveValue("ADMIN");
});
