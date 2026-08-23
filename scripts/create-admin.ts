/**
 * Creates the first HOD / admin account.
 *
 * The app has no public sign-up — accounts are created from Users & access —
 * so a freshly migrated database has no way in. This makes exactly one real
 * ADMIN user, with no demo data attached.
 *
 *   npm run create-admin
 *
 * Against production, point it at Neon for the one command:
 *
 *   DATABASE_URL="<neon-pooled>" DIRECT_URL="<neon-direct>" npm run create-admin
 *
 * Every field can also come from the environment (ADMIN_NAME, ADMIN_EMAIL,
 * ADMIN_PASSWORD, ADMIN_DESIGNATION); whatever is supplied is not prompted for.
 */
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { PrismaClient } from "@prisma/client";

import { MIN_PASSWORD_LENGTH, hashPassword } from "../src/lib/password";

const prisma = new PrismaClient();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class InputError extends Error {}

const rl = createInterface({ input: stdin, output: stdout });

/**
 * readline drops any line that arrives while no question is pending, which
 * happens whenever stdin is a pipe rather than a terminal — the whole input
 * lands at once and every answer after the first is lost. Queue lines instead,
 * so the script behaves the same typed by hand or fed from a heredoc.
 */
const pending: string[] = [];
const waiting: ((line: string | null) => void)[] = [];
let inputClosed = false;

rl.on("line", (line) => {
  const waiter = waiting.shift();
  if (waiter) waiter(line);
  else pending.push(line);
});

rl.on("close", () => {
  inputClosed = true;
  // Release anyone still waiting, rather than hanging until the process exits.
  while (waiting.length) waiting.shift()!(null);
});

function nextLine(): Promise<string | null> {
  if (pending.length) return Promise.resolve(pending.shift()!);
  if (inputClosed) return Promise.resolve(null);
  return new Promise((resolve) => waiting.push(resolve));
}

async function prompt(question: string, fallback: string | undefined, secret: boolean) {
  if (fallback) return fallback.trim();

  const output = stdout as NodeJS.WriteStream & { muted?: boolean };
  const originalWrite = output.write.bind(output);

  stdout.write(question);

  // Suppress the echo of what is being typed, but only while it is being typed.
  if (secret) {
    output.write = ((chunk: string | Uint8Array, ...args: unknown[]) =>
      output.muted ? true : originalWrite(chunk, ...(args as []))) as typeof output.write;
    output.muted = true;
  }

  try {
    const line = await nextLine();
    if (line === null) throw new InputError("Input ended before every question was answered.");
    return line.trim();
  } finally {
    if (secret) {
      output.muted = false;
      output.write = originalWrite;
      stdout.write("\n");
    }
  }
}

const ask = (question: string, fallback?: string) => prompt(question, fallback, false);
const askSecret = (question: string, fallback?: string) => prompt(question, fallback, true);

/** Host only — never print credentials, and make the target unmistakable. */
function describeTarget() {
  const url = process.env.DATABASE_URL;
  if (!url) return "(DATABASE_URL is not set)";
  try {
    return new URL(url).host;
  } catch {
    return "(unparseable DATABASE_URL)";
  }
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new InputError(
      "DATABASE_URL is not set. Add it to .env, or pass it inline to target Neon.",
    );
  }

  console.log(`\nCreating an admin account in: ${describeTarget()}\n`);

  const name = await ask("Full name: ", process.env.ADMIN_NAME);
  if (name.length < 2) throw new InputError("Enter a name.");

  const rawEmail = await ask("Email: ", process.env.ADMIN_EMAIL);
  const email = rawEmail.toLowerCase();
  if (!EMAIL_PATTERN.test(email)) throw new InputError("That is not a valid email address.");

  // Check before asking for a password, so a doomed run fails fast.
  if (await prisma.user.findUnique({ where: { email } })) {
    throw new InputError(
      `A user with ${email} already exists.\n` +
        "To change their password, sign in as an admin and use Users & access → Reset password.",
    );
  }

  const password = await askSecret("Password: ", process.env.ADMIN_PASSWORD);
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new InputError(`Passwords must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }

  const designation =
    (await ask("Designation [Head of Department]: ", process.env.ADMIN_DESIGNATION)) ||
    "Head of Department";

  const existingAdmins = await prisma.user.count({ where: { role: "ADMIN" } });
  if (existingAdmins > 0) {
    console.log(
      `\nNote: ${existingAdmins} admin account(s) already exist. Creating another one.`,
    );
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      designation,
      passwordHash: await hashPassword(password),
      role: "ADMIN",
      // Admins always hold special-care access, matching createUser().
      specialCareAccess: true,
      isActive: true,
    },
  });

  console.log(`\n✓ Created ${user.name} <${user.email}> as HOD / Admin.`);
  console.log("  Sign in at /login, then add the rest of the department from Users & access.\n");
}

main()
  .catch((error) => {
    if (error instanceof InputError) {
      console.error(`\n✗ ${error.message}\n`);
    } else {
      console.error("\n✗ Could not create the account:\n", error);
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
