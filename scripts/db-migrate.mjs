/**
 * Applies pending Prisma migrations during the build.
 *
 * Prisma Migrate takes advisory locks, which PgBouncer in transaction mode —
 * what Neon's pooled endpoint runs — does not support. So migrations must go
 * over a direct connection even though the app's runtime queries go through
 * the pooler.
 *
 * DIRECT_URL is the way to say that explicitly, and remains the recommended
 * setup. When it is missing this resolves a sensible direct URL anyway, rather
 * than failing the whole deploy over one unset variable.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * node_modules/.bin is only on PATH when a command runs through an npm script.
 * Resolve the local CLI directly so this works however it is invoked.
 */
function prismaBin() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const local = join(root, "node_modules", ".bin", process.platform === "win32" ? "prisma.cmd" : "prisma");
  return existsSync(local) ? local : "prisma";
}

/** Host only — a connection string carries the password. */
function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return "(unparseable URL)";
  }
}

function resolveMigrationUrl() {
  const { DATABASE_URL, DIRECT_URL } = process.env;

  if (!DATABASE_URL) {
    throw new Error(
      "DATABASE_URL is not set.\n" +
        "Set it to your database connection string — on Vercel, under " +
        "Settings -> Environment Variables.",
    );
  }

  if (DIRECT_URL) {
    console.log(`Migrating via DIRECT_URL (${hostOf(DIRECT_URL)}).`);
    return DIRECT_URL;
  }

  // Neon's pooled host is the direct host with "-pooler" inserted, so the
  // direct endpoint can be recovered by removing it.
  try {
    const url = new URL(DATABASE_URL);
    if (url.hostname.includes("-pooler")) {
      url.hostname = url.hostname.replace("-pooler", "");
      console.warn(
        `DIRECT_URL is not set and DATABASE_URL points at a pooled endpoint.\n` +
          `Migrating via the derived direct endpoint (${url.host}) instead, ` +
          `because migrations cannot run through a connection pooler.\n` +
          `Set DIRECT_URL to your database's direct connection string to be explicit.`,
      );
      return url.toString();
    }
  } catch {
    // Not parseable as a URL — hand it to Prisma unchanged and let it report why.
  }

  console.log(`DIRECT_URL is not set; migrating via DATABASE_URL (${hostOf(DATABASE_URL)}).`);
  return DATABASE_URL;
}

let migrationUrl;
try {
  migrationUrl = resolveMigrationUrl();
} catch (error) {
  // A misconfigured deploy should read as instructions, not a stack trace.
  console.error(`\n\u2717 ${error.message}\n`);
  process.exit(1);
}

const result = spawnSync(prismaBin(), ["migrate", "deploy"], {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: { ...process.env, DIRECT_URL: migrationUrl },
});

if (result.error) {
  console.error(`\n\u2717 Could not run prisma migrate deploy: ${result.error.message}\n`);
  process.exit(1);
}

process.exit(result.status ?? 1);
