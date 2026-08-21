"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import { deriveDeliveryStatus } from "@/lib/delivery-status";
import { dateField, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, canEditSubject } from "@/lib/rbac";

const subjectSchema = z.object({
  name: z.string().trim().min(2, "Enter the subject name."),
  code: z.string().trim().min(1, "Enter the subject code."),
  batchId: z.string().min(1, "Pick a batch."),
  semester: z.coerce.number().int().min(1).max(12),
  facultyId: optionalText,
});

const planSchema = z.object({
  subjectId: z.string().min(1),
  sessionNumber: z.coerce.number().int().min(1, "Session number starts at 1."),
  topic: z.string().trim().min(2, "Enter the topic."),
  unit: optionalText,
  plannedDate: dateField,
});

const deliverySchema = z.object({
  sessionPlanId: z.string().min(1),
  actualDate: dateField,
  topicCovered: z.string().trim().min(2, "Enter what was actually covered."),
  remarks: optionalText,
});

/* --- Subjects ------------------------------------------------------------ */

export async function createSubject(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(subjectSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let newId = "";
  const state = await runAction(async () => {
    await requireUser();
    const created = await prisma.subject.create({ data: parsed.data });
    newId = created.id;
    revalidatePath("/academics/subjects");
  });

  if (state.ok) redirect(`/academics/subjects/${newId}`);
  return state;
}

export async function updateSubject(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(subjectSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const existing = await prisma.subject.findUnique({ where: { id } });
    assert(Boolean(existing), "That subject no longer exists.");
    assert(canEditSubject(user, existing!), "You can only edit subjects you teach.");

    await prisma.subject.update({ where: { id }, data: parsed.data });
    revalidatePath("/academics/subjects");
    revalidatePath(`/academics/subjects/${id}`);
  });

  if (state.ok) redirect(`/academics/subjects/${id}`);
  return state;
}

export async function deleteSubject(formData: FormData) {
  await requireAdmin(); // takes the whole session plan and delivery record with it
  await prisma.subject.delete({ where: { id: String(formData.get("id")) } });
  revalidatePath("/academics/subjects");
  redirect("/academics/subjects");
}

/* --- Session plan -------------------------------------------------------- */

async function assertCanEditPlanFor(subjectId: string) {
  const user = await requireUser();
  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  assert(Boolean(subject), "That subject no longer exists.");
  assert(canEditSubject(user, subject!), "You can only plan sessions for subjects you teach.");
  return user;
}

export async function addSessionPlan(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(planSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await assertCanEditPlanFor(parsed.data.subjectId);
    await prisma.sessionPlan.create({ data: parsed.data });
    revalidatePath(`/academics/subjects/${parsed.data.subjectId}/plan`);
    revalidatePath(`/academics/subjects/${parsed.data.subjectId}/delivery`);
  });

  return state;
}

export async function deleteSessionPlan(formData: FormData) {
  const id = String(formData.get("id"));
  const plan = await prisma.sessionPlan.findUnique({ where: { id } });
  assert(Boolean(plan), "That session no longer exists.");
  await assertCanEditPlanFor(plan!.subjectId);

  await prisma.sessionPlan.delete({ where: { id } });
  revalidatePath(`/academics/subjects/${plan!.subjectId}/plan`);
}

/* --- Actual delivery ----------------------------------------------------- */

export async function recordDelivery(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(deliverySchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const plan = await prisma.sessionPlan.findUnique({ where: { id: parsed.data.sessionPlanId } });
    assert(Boolean(plan), "That planned session no longer exists.");
    const user = await assertCanEditPlanFor(plan!.subjectId);

    const status = deriveDeliveryStatus(plan!.plannedDate, parsed.data.actualDate);
    const payload = { ...parsed.data, status, recordedById: user.id };

    // One delivery per planned session — re-submitting corrects the record.
    await prisma.sessionDelivery.upsert({
      where: { sessionPlanId: parsed.data.sessionPlanId },
      create: payload,
      update: payload,
    });

    revalidatePath(`/academics/subjects/${plan!.subjectId}/delivery`);
  });

  return state;
}

/** Marks a planned session as never delivered — visible variance, not a silent gap. */
export async function markSessionSkipped(formData: FormData) {
  const sessionPlanId = String(formData.get("sessionPlanId"));
  const plan = await prisma.sessionPlan.findUnique({ where: { id: sessionPlanId } });
  assert(Boolean(plan), "That planned session no longer exists.");
  const user = await assertCanEditPlanFor(plan!.subjectId);

  const payload = {
    sessionPlanId,
    actualDate: plan!.plannedDate,
    topicCovered: plan!.topic,
    status: "SKIPPED" as const,
    remarks: "Not delivered.",
    recordedById: user.id,
  };

  await prisma.sessionDelivery.upsert({
    where: { sessionPlanId },
    create: payload,
    update: payload,
  });

  revalidatePath(`/academics/subjects/${plan!.subjectId}/delivery`);
}

export async function clearDelivery(formData: FormData) {
  const sessionPlanId = String(formData.get("sessionPlanId"));
  const plan = await prisma.sessionPlan.findUnique({ where: { id: sessionPlanId } });
  assert(Boolean(plan), "That planned session no longer exists.");
  await assertCanEditPlanFor(plan!.subjectId);

  await prisma.sessionDelivery.deleteMany({ where: { sessionPlanId } });
  revalidatePath(`/academics/subjects/${plan!.subjectId}/delivery`);
}
