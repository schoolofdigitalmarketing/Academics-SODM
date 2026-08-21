"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import { dateField, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, isAdmin } from "@/lib/rbac";

const schema = z.object({
  userId: z.string().min(1, "Pick a faculty member."),
  type: z.enum(["PUBLICATION", "AWARD", "CERTIFICATION", "TRAINING"]),
  title: z.string().trim().min(2, "Enter a title."),
  description: optionalText,
  issuingOrg: optionalText,
  date: dateField,
  link: optionalText,
});

/** Faculty log their own achievements; only the HOD can log them for someone else. */
function assertOwnRecord(actorId: string, actorIsAdmin: boolean, subjectId: string) {
  assert(
    actorIsAdmin || actorId === subjectId,
    "You can only record achievements against your own name.",
  );
}

export async function createFacultyAchievement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let newId = "";
  const state = await runAction(async () => {
    const user = await requireUser();
    assertOwnRecord(user.id, isAdmin(user), parsed.data.userId);

    const created = await prisma.facultyAchievement.create({ data: parsed.data });
    newId = created.id;
    revalidatePath("/faculty-achievements");
  });

  if (state.ok) redirect(`/faculty-achievements/${newId}`);
  return state;
}

export async function updateFacultyAchievement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const existing = await prisma.facultyAchievement.findUnique({ where: { id } });
    assert(Boolean(existing), "That record no longer exists.");
    assertOwnRecord(user.id, isAdmin(user), existing!.userId);
    assertOwnRecord(user.id, isAdmin(user), parsed.data.userId);

    await prisma.facultyAchievement.update({ where: { id }, data: parsed.data });
    revalidatePath("/faculty-achievements");
    revalidatePath(`/faculty-achievements/${id}`);
  });

  if (state.ok) redirect(`/faculty-achievements/${id}`);
  return state;
}

export async function deleteFacultyAchievement(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));

  const existing = await prisma.facultyAchievement.findUnique({ where: { id } });
  assert(Boolean(existing), "That record no longer exists.");
  assertOwnRecord(user.id, isAdmin(user), existing!.userId);

  await prisma.facultyAchievement.delete({ where: { id } });
  revalidatePath("/faculty-achievements");
  redirect("/faculty-achievements");
}

export async function setFacultyAchievementApproval(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const approvalStatus = String(formData.get("approvalStatus")) as "APPROVED" | "REJECTED";

  await prisma.facultyAchievement.update({ where: { id }, data: { approvalStatus } });
  revalidatePath("/faculty-achievements");
  revalidatePath(`/faculty-achievements/${id}`);
}
