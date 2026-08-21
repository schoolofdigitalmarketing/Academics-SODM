"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireAdmin, requireUser } from "@/lib/auth";
import { dateField, optionalText, parseForm, runAction, type ActionState } from "@/lib/forms";
import { prisma } from "@/lib/prisma";

/* --- Placements ---------------------------------------------------------- */

const placementSchema = z.object({
  studentId: z.string().min(1, "Pick a student."),
  companyName: z.string().trim().min(2, "Enter the company."),
  role: z.string().trim().min(2, "Enter the role."),
  type: z.enum(["INTERNSHIP", "FULL_TIME"]),
  packageCTC: optionalText,
  placementDate: dateField,
  status: z.enum(["OFFERED", "JOINED", "DECLINED"]),
});

export async function createPlacement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(placementSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireUser();
    await prisma.placementRecord.create({ data: parsed.data });
    revalidatePath("/placements");
  });

  if (state.ok) redirect("/placements");
  return state;
}

export async function updatePlacement(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const id = String(formData.get("id"));
  const parsed = parseForm(placementSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireUser();
    await prisma.placementRecord.update({ where: { id }, data: parsed.data });
    revalidatePath("/placements");
  });

  if (state.ok) redirect("/placements");
  return state;
}

export async function deletePlacement(formData: FormData) {
  await requireUser();
  await prisma.placementRecord.delete({ where: { id: String(formData.get("id")) } });
  revalidatePath("/placements");
  redirect("/placements");
}

/* --- Alumni -------------------------------------------------------------- */

const alumniSchema = z.object({
  studentId: z.string().min(1),
  currentEmployer: optionalText,
  designation: optionalText,
  contactEmail: optionalText,
  linkedIn: optionalText,
  higherStudies: optionalText,
});

/** One profile per student — saving twice updates rather than duplicating. */
export async function saveAlumniProfile(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const parsed = parseForm(alumniSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };

  const state = await runAction(async () => {
    await requireUser();
    const { studentId, ...rest } = parsed.data;
    await prisma.alumniProfile.upsert({
      where: { studentId },
      create: { studentId, ...rest },
      update: rest,
    });
    revalidatePath("/alumni");
  });

  if (state.ok) redirect("/alumni");
  return state;
}

/* --- Timetable ----------------------------------------------------------- */

const slotSchema = z.object({
  facultyId: z.string().min(1, "Pick a faculty member."),
  subjectId: optionalText,
  day: z.enum(["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"]),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "Use a 24-hour time like 09:30."),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, "Use a 24-hour time like 10:30."),
  room: optionalText,
});

export async function createSlot(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = parseForm(slotSchema, formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message };
  if (parsed.data.endTime <= parsed.data.startTime) {
    return { error: "The end time must be after the start time." };
  }

  return runAction(async () => {
    await requireUser();
    await prisma.timetableSlot.create({ data: parsed.data });
    revalidatePath("/timetable");
  });
}

export async function deleteSlot(formData: FormData) {
  await requireAdmin();
  await prisma.timetableSlot.delete({ where: { id: String(formData.get("id")) } });
  revalidatePath("/timetable");
}
