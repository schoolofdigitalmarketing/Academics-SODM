import "server-only";

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";

import { prisma } from "@/lib/prisma";

// Re-exported so existing callers are unchanged; the implementation lives in
// a server-only-free module the create-admin CLI can import too.
export { hashPassword, verifyPassword } from "@/lib/password";

const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || "sodm_session";
const SESSION_DAYS = 14;

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  designation: string | null;
  specialCareAccess: boolean;
  /** The school this person files a monthly report for; null for the Director. */
  schoolId: string | null;
};

/**
 * Sessions are stored in the database rather than signed into the cookie, so
 * deactivating a user or revoking `specialCareAccess` takes effect on their
 * very next request instead of whenever a token would have expired.
 * Only the SHA-256 of the token is persisted — a database leak does not hand
 * an attacker usable session tokens.
 */
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: { tokenHash: hashToken(token), userId, expiresAt },
  });

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session
      .deleteMany({ where: { tokenHash: hashToken(token) } })
      .catch(() => undefined);
  }
  store.delete(COOKIE_NAME);
}

/** Revoke every session for a user — used when an admin deactivates them. */
export async function revokeAllSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } });
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) return null;
  if (!session.user.isActive) return null;

  const { id, name, email, role, designation, specialCareAccess, schoolId } = session.user;
  return { id, name, email, role, designation, specialCareAccess, schoolId };
}

/** Use in every protected page and server action. Redirects if signed out. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard?denied=admin");
  return user;
}

/** The Director is campus-wide and is NOT an ADMIN — see src/lib/rbac.ts. */
export async function requireDirector(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "DIRECTOR") redirect("/dashboard?denied=director");
  return user;
}

/** Constant-time compare for the cron shared secret. */
export function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
