"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { checkboxField, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, canManageBranding } from "@/lib/rbac";

const schema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1, "Give the school a name."),
  deckLabel: z.string().trim().min(1, "The slide tag cannot be blank."),
  deckGroup: z.string().trim().min(1, "Every school needs a slide group."),
  deckOrder: z.coerce.number().int().min(0).max(999),
  isActive: checkboxField,
});

/**
 * Schools are seeded with their codes, which are the only part the deck prints.
 * Full names, the slide tag and deck order are editable here so the department
 * can correct them without a code change.
 */
export async function updateSchool(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const { id, ...values } = parsed.data;

  return runAction(async () => {
    const user = await requireUser();
    assert(canManageBranding(user), "You cannot edit the school list.");
    await prisma.school.update({ where: { id }, data: values });
    revalidatePath("/schools");
    revalidatePath("/directors-presentation");
  });
}
