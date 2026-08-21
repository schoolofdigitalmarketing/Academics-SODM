"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import { dateField, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, canEditRecord } from "@/lib/rbac";

const schema = z
  .object({
    studentId: z.string().min(1, "Pick a student."),
    eventId: optionalText,
    competitionName: optionalText,
    level: z.enum(["WINNER", "RUNNER_UP", "PARTICIPANT", "CERTIFICATE"]),
    position: optionalText,
    date: dateField,
    remarks: optionalText,
  })
  .refine((data) => data.eventId || data.competitionName, {
    message: "Pick an event, or name the external competition.",
    path: ["competitionName"],
  });

export async function createAchievement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let newId = "";
  const state = await runAction(async () => {
    const user = await requireUser();
    const created = await prisma.studentAchievement.create({
      data: { ...parsed.data, recordedById: user.id },
    });
    newId = created.id;
    revalidatePath("/achievements");
  });

  if (state.ok) redirect(`/achievements/${newId}`);
  return state;
}

export async function updateAchievement(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(schema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const existing = await prisma.studentAchievement.findUnique({ where: { id } });
    assert(Boolean(existing), "That record no longer exists.");
    assert(canEditRecord(user, existing!), "You can only edit achievements you recorded.");

    await prisma.studentAchievement.update({ where: { id }, data: parsed.data });
    revalidatePath("/achievements");
    revalidatePath(`/achievements/${id}`);
  });

  if (state.ok) redirect(`/achievements/${id}`);
  return state;
}

export async function deleteAchievement(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));

  const existing = await prisma.studentAchievement.findUnique({ where: { id } });
  assert(Boolean(existing), "That record no longer exists.");
  assert(canEditRecord(user, existing!), "You can only delete achievements you recorded.");

  await prisma.studentAchievement.delete({ where: { id } });
  revalidatePath("/achievements");
  redirect("/achievements");
}

export async function setAchievementApproval(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id"));
  const approvalStatus = String(formData.get("approvalStatus")) as "APPROVED" | "REJECTED";

  await prisma.studentAchievement.update({ where: { id }, data: { approvalStatus } });
  revalidatePath("/achievements");
  revalidatePath(`/achievements/${id}`);
}
