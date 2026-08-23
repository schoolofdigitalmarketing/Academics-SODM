import bcrypt from "bcryptjs";

/**
 * Password hashing, deliberately kept free of `server-only` so the
 * create-admin CLI can bootstrap the first account with exactly the same
 * hashing the app uses. Nothing here touches request state.
 */

const BCRYPT_COST = 12;

export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, BCRYPT_COST);
}

export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/** Shared with the admin form in src/lib/actions/users.ts. */
export const MIN_PASSWORD_LENGTH = 8;
