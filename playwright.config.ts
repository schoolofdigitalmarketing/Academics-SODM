import { defineConfig } from "@playwright/test";

/**
 * Deliberately small: the app is verified by hand, but the access rules around
 * the special-care module are the one thing that must never regress silently.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://127.0.0.1:3100",
    trace: "off",
    // Use whichever Chromium the environment already provides, when the
    // bundled build Playwright expects is not the one installed.
    launchOptions: process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  },
});
