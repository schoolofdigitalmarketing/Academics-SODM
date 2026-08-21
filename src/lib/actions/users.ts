"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { hashPassword, requireAdmin, revokeAllSessions } from "@/lib/auth";
import { optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";

const baseSchema = z.object({
  name: z.string().trim().min(2, "Enter a name."),
  email: z.string().trim().email("Enter a valid email."),
  designation: optionalText,
  role: z.enum(["ADMIN", "FACULTY"]),
  specialCareAccess: optionalText,
  isActive: optionalText,
});

const createSchema = baseSchema.extend({
  password: z.string().min(8, "Passwords must be at least 8 characters."),
});

export async function createUser(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(createSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireAdmin();
    const { password, specialCareAccess, isActive, email, ...rest } = parsed.data;

    await prisma.user.create({
      data: {
        ...rest,
        email: email.toLowerCase(),
        passwordHash: await hashPassword(password),
        // An ADMIN always holds special-care access; the flag exists so a
        // non-admin counsellor can hold it too.
        specialCareAccess: rest.role === "ADMIN" || specialCareAccess === "on",
        isActive: isActive === "on",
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
    const { specialCareAccess, isActive, email, ...rest } = parsed.data;
    const active = isActive === "on";

    // Don't let the last admin lock everyone out of user management.
    if (id === admin.id && (rest.role !== "ADMIN" || !active)) {
      throw new Error("You cannot remove your own admin access.");
    }

    await prisma.user.update({
      where: { id },
      data: {
        ...rest,
        email: email.toLowerCase(),
        specialCareAccess: rest.role === "ADMIN" || specialCareAccess === "on",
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
