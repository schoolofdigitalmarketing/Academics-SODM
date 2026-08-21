"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import { dateField, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import * as care from "@/lib/specialCare";

/**
 * Every action here delegates to src/lib/specialCare.ts, which re-checks
 * access on each call — this file never touches Prisma directly.
 */

const recordSchema = z.object({
  studentId: z.string().min(1, "Pick a student."),
  category: z.enum(["ACADEMIC", "HEALTH", "PERSONAL", "FINANCIAL", "OTHER"]),
  description: z.string().trim().min(2, "Describe the concern."),
  severity: z.enum(["LOW", "MEDIUM", "HIGH"]),
  status: z.enum(["OPEN", "MONITORING", "RESOLVED"]),
});

const followUpSchema = z.object({
  careRecordId: z.string().min(1),
  actionDate: dateField,
  actionTaken: z.string().trim().min(2, "Describe what was done."),
  nextSteps: optionalText,
});

export async function createCareRecord(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseForm(recordSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let newId = "";
  const state = await runAction(async () => {
    const user = await requireUser();
    const created = await care.createCareRecord(user, parsed.data);
    newId = created.id;
    revalidatePath("/special-care");
  });

  if (state.ok) redirect(`/special-care/${newId}`);
  return state;
}

export async function updateCareRecord(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(recordSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const { studentId: _studentId, ...rest } = parsed.data;
    await care.updateCareRecord(user, id, rest);
    revalidatePath("/special-care");
    revalidatePath(`/special-care/${id}`);
  });

  if (state.ok) redirect(`/special-care/${id}`);
  return state;
}

export async function deleteCareRecord(formData: FormData) {
  const user = await requireUser();
  await care.deleteCareRecord(user, String(formData.get("id")));
  revalidatePath("/special-care");
  redirect("/special-care");
}

export async function addFollowUp(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(followUpSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    await care.addFollowUp(user, parsed.data);
    revalidatePath(`/special-care/${parsed.data.careRecordId}`);
  });

  if (state.ok) redirect(`/special-care/${String(formData.get("careRecordId"))}`);
  return state;
}

export async function deleteFollowUp(formData: FormData) {
  const user = await requireUser();
  const removed = await care.deleteFollowUp(user, String(formData.get("id")));
  revalidatePath(`/special-care/${removed.careRecordId}`);
}
