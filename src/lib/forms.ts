import { z } from "zod";

import { ForbiddenError } from "@/lib/rbac";
import "@/lib/zod-config";

/** Shape every form-bound server action returns. */
export type ActionState = { error?: string; ok?: boolean };

/** Empty string from an untouched input should mean "not provided", not "". */
export const optionalText = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : v))
  .nullable();

export const dateField = z.string().min(1, "Pick a date.").transform((v) => new Date(v));

export const optionalDate = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : new Date(v)))
  .nullable();

/**
 * An unchecked checkbox is omitted from FormData entirely, so it must be
 * optional at the schema level — treating it as a plain string rejects the
 * form with "Required" the moment someone unticks the box.
 */
export const checkboxField = z
  .union([z.literal("on"), z.literal("")])
  .optional()
  .transform((value) => value === "on");

export const optionalInt = z
  .string()
  .trim()
  .transform((v) => (v === "" ? null : Number(v)))
  .refine((v) => v === null || Number.isFinite(v), "Enter a number.")
  .nullable();

export function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  return schema.safeParse(Object.fromEntries(formData));
}

/**
 * Wraps an action body so permission failures and unique-constraint clashes
 * come back as a message on the form instead of a crashed page.
 */
export async function runAction(fn: () => Promise<void>): Promise<ActionState> {
  try {
    await fn();
    return { ok: true };
  } catch (error) {
    if (error instanceof ForbiddenError) return { error: error.message };
    if (isRedirectError(error)) throw error;
    if (isUniqueViolation(error)) {
      return { error: "That record already exists — check for a duplicate entry." };
    }
    console.error(error);
    return { error: "Something went wrong saving that. Please try again." };
  }
}

function isUniqueViolation(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: string }).code === "P2002"
  );
}

/** next/navigation signals redirect() by throwing — it must not be swallowed. */
function isRedirectError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof (error as { digest?: unknown }).digest === "string" &&
    (error as { digest: string }).digest.startsWith("NEXT_REDIRECT")
  );
}
