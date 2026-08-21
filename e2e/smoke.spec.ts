import { expect, test, type Page } from "@playwright/test";

const PASSWORD = "sodm12345";

const USERS = {
  hod: "hod@sodm.test",
  counsellor: "counsellor@sodm.test",
  faculty: "faculty1@sodm.test",
};

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
}

test("signed-out visitors are sent to the login page", async ({ page }) => {
  await page.goto("/students");
  await expect(page).toHaveURL(/\/login/);
});

test("bad credentials are rejected", async ({ page }) => {
  await page.goto("/login");
  await page.fill('input[name="email"]', USERS.hod);
  await page.fill('input[name="password"]', "wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email or password.")).toBeVisible();
});

test("the HOD sees every module, including the restricted ones", async ({ page }) => {
  await signIn(page, USERS.hod);

  await expect(page.getByRole("link", { name: "Special Care" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Users & Access" })).toBeVisible();

  await page.goto("/special-care");
  await expect(page).toHaveURL(/\/special-care/);
  await expect(page.getByRole("heading", { name: /special care/i })).toBeVisible();
});

test("a counsellor reaches special care without being an admin", async ({ page }) => {
  await signIn(page, USERS.counsellor);

  await expect(page.getByRole("link", { name: "Special Care" })).toBeVisible();
  // The flag grants the sensitive module, not user management.
  await expect(page.getByRole("link", { name: "Users & Access" })).toHaveCount(0);

  await page.goto("/special-care");
  await expect(page).toHaveURL(/\/special-care/);
});

/**
 * The highest-risk regression in the whole app: plain faculty must not reach
 * special-care records, by nav or by typing the URL.
 */
test("plain faculty are blocked from special care and user management", async ({ page }) => {
  await signIn(page, USERS.faculty);

  await expect(page.getByRole("link", { name: "Special Care" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Users & Access" })).toHaveCount(0);

  await page.goto("/special-care");
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText(/Special care records are restricted/i)).toBeVisible();

  await page.goto("/users");
  await expect(page).toHaveURL(/\/dashboard/);
});

test("faculty can create an event end to end", async ({ page }) => {
  await signIn(page, USERS.faculty);

  await page.goto("/events/new");
  const name = `Playwright Test Event ${Date.now()}`;
  await page.fill('input[name="name"]', name);
  await page.fill('input[name="startDate"]', "2026-11-05");
  await page.fill('input[name="venue"]', "Seminar Hall");
  await page.getByRole("main").getByRole("button", { name: "Save" }).click();

  await page.waitForURL(/\/events\/[^/]+$/);
  await expect(page.getByRole("heading", { name })).toBeVisible();
  // Newly created records start unapproved and wait for the HOD.
  await expect(page.getByText("Pending")).toBeVisible();

  await page.goto("/events");
  await expect(page.getByRole("link", { name })).toBeVisible();
});

/**
 * Fetched from inside the page rather than via page.request, so the session
 * cookie is sent under normal browser rules.
 */
async function fetchExport(page: Page) {
  return page.evaluate(async () => {
    const response = await fetch("/api/export?report=students");
    return { status: response.status, contentType: response.headers.get("content-type") ?? "" };
  });
}

test("faculty cannot export spreadsheets", async ({ page }) => {
  await signIn(page, USERS.faculty);
  expect((await fetchExport(page)).status).toBe(403);
});

test("the HOD can export a spreadsheet", async ({ page }) => {
  await signIn(page, USERS.hod);
  const result = await fetchExport(page);
  expect(result.status).toBe(200);
  expect(result.contentType).toContain("spreadsheetml");
});

test("the class delivery record shows planned-vs-actual variance", async ({ page }) => {
  await signIn(page, USERS.hod);
  await page.goto("/academics/subjects");

  await page.getByRole("link", { name: "Search Engine Optimisation" }).click();
  await expect(page.getByText("Delayed").first()).toBeVisible();
  await expect(page.getByText("Skipped").first()).toBeVisible();
  await expect(page.getByText("Not logged").first()).toBeVisible();
});
