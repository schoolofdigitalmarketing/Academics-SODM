import type { SessionUser } from "@/lib/auth";

/**
 * Central permission helpers. Every server action calls one of these BEFORE
 * touching Prisma — the middleware and the hidden nav items are conveniences,
 * this file is the actual security boundary.
 */

export function isAdmin(user: SessionUser) {
  return user.role === "ADMIN";
}

/**
 * Special Care access is deliberately a flag rather than a role, so a faculty
 * counsellor can be granted it without also gaining full admin rights.
 */
export function canAccessSpecialCare(user: SessionUser) {
  return user.role === "ADMIN" || user.specialCareAccess;
}

/** Faculty may edit what they created; admins may edit anything. */
export function canEditRecord(
  user: SessionUser,
  record: { createdById?: string | null; recordedById?: string | null; userId?: string | null },
) {
  if (isAdmin(user)) return true;
  const owner = record.createdById ?? record.recordedById ?? record.userId;
  return owner === user.id;
}

/** Faculty may only log delivery for subjects they teach. */
export function canEditSubject(user: SessionUser, subject: { facultyId: string | null }) {
  return isAdmin(user) || subject.facultyId === user.id;
}

/** Faculty may only work on their own mentorship assignments. */
export function canEditMentorship(user: SessionUser, assignment: { mentorId: string }) {
  return isAdmin(user) || assignment.mentorId === user.id;
}

export class ForbiddenError extends Error {
  constructor(message = "You do not have permission to do that.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function assert(condition: boolean, message?: string): asserts condition {
  if (!condition) throw new ForbiddenError(message);
}
