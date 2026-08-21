"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/lib/auth";
import {
  dateField,
  optionalDate,
  optionalText,
  parseForm,
  runAction,
  type ActionState,
} from "@/lib/forms";
import { prisma } from "@/lib/prisma";
import { assert, canEditMentorship, isAdmin } from "@/lib/rbac";

const assignmentSchema = z.object({
  mentorId: z.string().min(1, "Pick a mentor."),
  studentId: z.string().min(1, "Pick a student."),
  startDate: dateField,
  endDate: optionalDate,
  isActive: optionalText,
});

const logSchema = z.object({
  assignmentId: z.string().min(1),
  meetingDate: dateField,
  notes: z.string().trim().min(2, "Write what was discussed."),
  progressSummary: optionalText,
  actionItems: optionalText,
  nextMeetingDate: optionalDate,
});

export async function createAssignment(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseForm(assignmentSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  let newId = "";
  const state = await runAction(async () => {
    const user = await requireUser();
    // Only the HOD assigns mentors to other people.
    assert(
      isAdmin(user) || parsed.data.mentorId === user.id,
      "Only the HOD can assign a mentor other than yourself.",
    );

    const { isActive, ...rest } = parsed.data;
    const created = await prisma.mentorshipAssignment.create({
      data: { ...rest, isActive: isActive === "on" },
    });
    newId = created.id;
    revalidatePath("/mentorship");
  });

  if (state.ok) redirect(`/mentorship/${newId}`);
  return state;
}

export async function updateAssignment(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(assignmentSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const existing = await prisma.mentorshipAssignment.findUnique({ where: { id } });
    assert(Boolean(existing), "That assignment no longer exists.");
    assert(canEditMentorship(user, existing!), "You can only manage your own mentees.");
    assert(
      isAdmin(user) || parsed.data.mentorId === user.id,
      "Only the HOD can reassign a mentee to someone else.",
    );

    const { isActive, ...rest } = parsed.data;
    await prisma.mentorshipAssignment.update({
      where: { id },
      data: { ...rest, isActive: isActive === "on" },
    });
    revalidatePath("/mentorship");
    revalidatePath(`/mentorship/${id}`);
  });

  if (state.ok) redirect(`/mentorship/${id}`);
  return state;
}

export async function deleteAssignment(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));

  const existing = await prisma.mentorshipAssignment.findUnique({ where: { id } });
  assert(Boolean(existing), "That assignment no longer exists.");
  assert(canEditMentorship(user, existing!), "You can only manage your own mentees.");

  await prisma.mentorshipAssignment.delete({ where: { id } });
  revalidatePath("/mentorship");
  redirect("/mentorship");
}

export async function addMeetingLog(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(logSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    const user = await requireUser();
    const assignment = await prisma.mentorshipAssignment.findUnique({
      where: { id: parsed.data.assignmentId },
    });
    assert(Boolean(assignment), "That assignment no longer exists.");
    assert(canEditMentorship(user, assignment!), "You can only log meetings for your own mentees.");

    await prisma.mentorshipMeetingLog.create({
      data: { ...parsed.data, recordedById: user.id },
    });
    revalidatePath(`/mentorship/${parsed.data.assignmentId}`);
  });

  if (state.ok) redirect(`/mentorship/${String(formData.get("assignmentId"))}`);
  return state;
}

export async function deleteMeetingLog(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));

  const log = await prisma.mentorshipMeetingLog.findUnique({
    where: { id },
    include: { assignment: true },
  });
  assert(Boolean(log), "That log no longer exists.");
  assert(canEditMentorship(user, log!.assignment), "You can only manage your own mentees.");

  await prisma.mentorshipMeetingLog.delete({ where: { id } });
  revalidatePath(`/mentorship/${log!.assignmentId}`);
}
