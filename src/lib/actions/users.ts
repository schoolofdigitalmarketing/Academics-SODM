"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hashPassword, requireAdmin, revokeAllSessions } from "@/lib/auth";
import { checkboxField, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";

const baseSchema = z.object({
  name: z.string().trim().min(2, "Enter a name."),
  email: z.string().trim().pipe(z.email("Enter a valid email.")),
  designation: optionalText,
  role: z.enum(["ADMIN", "FACULTY", "DIRECTOR"]),
  // Only a Dean/HOD has one. The form disables the select for every other
  // role, and a disabled control submits nothing at all, so the field has to
  // tolerate being absent as well as empty.
  schoolId: optionalText.optional(),
  specialCareAccess: checkboxField,
  isActive: checkboxField,
});

/**
 * A school belongs to a Dean/HOD and nobody else. The Director covers the whole
 * campus, and faculty file no monthly report — so switching someone out of ADMIN
 * clears the school rather than leaving a stale one attached.
 */
function schoolFor(role: string, schoolId: string | null | undefined) {
  return role === "ADMIN" ? (schoolId || null) : null;
}

/**
 * An ADMIN always holds special-care access; the flag exists so a non-admin
 * counsellor can hold it too. The Director never does: the deck is campus-wide
 * figures, and DIRECTOR is deliberately not a superset of ADMIN.
 */
function specialCareFor(role: string, checked: boolean) {
  if (role === "ADMIN") return true;
  if (role === "DIRECTOR") return false;
  return checked;
}

const createSchema = baseSchema.extend({
  password: z.string().min(8, "Passwords must be at least 8 characters."),
});

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(createSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireAdmin();
    const { password, specialCareAccess, isActive, email, schoolId, ...rest } = parsed.data;

    await prisma.user.create({
      data: {
        ...rest,
        email: email.toLowerCase(),
        passwordHash: await hashPassword(password),
        schoolId: schoolFor(rest.role, schoolId),
        specialCareAccess: specialCareFor(rest.role, Boolean(specialCareAccess)),
        isActive,
      },
    });
    revalidatePath("/users");
  });

  if (state.ok) redirect("/users");
  return state;
}

export async function updateUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(baseSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const admin = await requireAdmin();
    const { specialCareAccess, isActive: active, email, schoolId, ...rest } = parsed.data;

    // Don't let the last admin lock everyone out of user management.
    if (id === admin.id && (rest.role !== "ADMIN" || !active)) {
      throw new Error("You cannot remove your own admin access.");
    }

    await prisma.user.update({
      where: { id },
      data: {
        ...rest,
        email: email.toLowerCase(),
        schoolId: schoolFor(rest.role, schoolId),
        specialCareAccess: specialCareFor(rest.role, Boolean(specialCareAccess)),
        isActive: active,
      },
    });

    // Deactivating or narrowing access must take effect immediately, not when
    // the person's existing session happens to expire.
    if (!active) await revokeAllSessions(id);

    revalidatePath("/users");
  });

  if (state.ok) redirect("/users");
  return state;
}

export async function resetPassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const password = String(formData.get("password") ?? "");
  if (password.length < 8) return { error: "Passwords must be at least 8 characters." };

  return runAction(async () => {
    await requireAdmin();
    await prisma.user.update({
      where: { id },
      data: { passwordHash: await hashPassword(password) },
    });
    // Force a fresh sign-in everywhere with the new password.
    await revokeAllSessions(id);
  });
}
